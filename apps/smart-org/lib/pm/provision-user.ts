// lib/pm/provision-user.ts — idempotent ERPNext user provisioning per Membership.
//
// Server-only. Never call from a client component or return raw secrets.
import 'server-only'
import { db, WorkspaceRole } from '@/lib/db'
import { encryptTenantToken, decryptTenantToken } from '@/lib/ai/crypto'
import { getErpSite, ErpSiteNotLinkedError } from './erp-site'
import type { ErpClient } from '@atlas/erpnext'
import { ErpNotFoundError } from '@atlas/erpnext'

// نقش‌های ERPNext بر اساس WorkspaceRole:
//  OWNER / ADMIN / MANAGER  ⇒  Projects User + Projects Manager
//  MEMBER                   ⇒  Projects User
//  VIEWER                   ⇒  تأمین نمی‌شود (فاز ۱)
// کارت ۱۲: `Membership.pmManager` از نقش workspace جداست — هر عضو تأمین‌شده
// (VIEWER نه) با این پرچم روشن، Projects Manager هم می‌گیرد، نقشش عوض نمی‌شود.
const ROLES_FOR_PM: WorkspaceRole[] = [
  WorkspaceRole.OWNER,
  WorkspaceRole.ADMIN,
  WorkspaceRole.MANAGER,
]
const ROLE_PROJECTS_USER = 'Projects User'
const ROLE_PROJECTS_MANAGER = 'Projects Manager'

function erpRolesForWorkspaceRole(role: WorkspaceRole, pmManager: boolean): string[] {
  const base = ROLES_FOR_PM.includes(role)
    ? [ROLE_PROJECTS_USER, ROLE_PROJECTS_MANAGER]
    : role === WorkspaceRole.MEMBER
      ? [ROLE_PROJECTS_USER]
      : [] // VIEWER — تأمین نمی‌شود، پرچم pmManager هم اثری ندارد
  if (pmManager && base.length > 0 && !base.includes(ROLE_PROJECTS_MANAGER)) {
    return [...base, ROLE_PROJECTS_MANAGER]
  }
  return base
}

/** ایمیل ERPNext: از User.email یا یک آدرس مصنوعی بر اساس membershipId. */
function erpEmail(userEmail: string | null | undefined, membershipId: string): string {
  if (userEmail && userEmail.trim()) return userEmail.trim()
  return `m-${membershipId}@users.atlas.invalid`
}

interface GenerateKeysResult {
  api_key: string
  api_secret: string
}

/** ساخت یا فعال‌سازی User در ERPNext و صدور جفت کلید API. */
async function ensureErpUser(
  client: ErpClient,
  email: string,
  firstName: string,
  membershipId: string,
  roles: string[],
): Promise<{ erpUser: string; apiKey: string; apiSecret: string }> {
  const roleRows = roles.map((role) => ({ role }))

  // بررسی وجود User با atlas_membership_id یا ایمیل
  let existingByMembershipId: Array<{ name: string }> = []
  try {
    existingByMembershipId = await client.getList<{ name: string }>('User', {
      fields: ['name'],
      filters: [['User', 'atlas_membership_id', '=', membershipId]],
      limit: 1,
    })
  } catch {
    // اگر خطا بود، ادامه دهیم
  }

  let existingByEmail: Array<{ name: string }> = []
  if (existingByMembershipId.length === 0) {
    try {
      existingByEmail = await client.getList<{ name: string }>('User', {
        fields: ['name'],
        filters: [['User', 'name', '=', email]],
        limit: 1,
      })
    } catch {
      // ادامه
    }
  }

  const existing = existingByMembershipId[0] ?? existingByEmail[0]

  if (existing) {
    // User موجود: فعال‌سازی و هم‌تراز کردن نقش‌ها
    await client.update('User', existing.name, {
      enabled: 1,
      atlas_membership_id: membershipId,
      roles: roleRows,
    })
  } else {
    // User جدید
    await client.insert('User', {
      email,
      first_name: firstName,
      user_type: 'System User',
      send_welcome_email: 0,
      atlas_membership_id: membershipId,
      roles: roleRows,
    })
  }

  const erpUser = existing?.name ?? email

  // صدور کلید جدید (هر بار secret تازه)
  const keys = await client.callMethod<GenerateKeysResult>(
    'frappe.core.doctype.user.user.generate_keys',
    { user: erpUser },
  )

  return { erpUser, apiKey: keys.api_key, apiSecret: keys.api_secret }
}

/** نتیجه‌ی تأمین یک Membership */
export type ProvisionResult = 'provisioned' | 'already_active' | 'skipped_viewer' | 'no_erp_site'

/**
 * idempotent: اگر ErpUserLink ی فعال هست ⇒ هیچ. وگرنه User ی ERPNext را
 * بساز یا (اگر موجود باشد) فعال کن و کلید بده.
 * VIEWER ⇒ تأمین نمی‌شود (فاز ۱).
 * بی ErpSiteLink ⇒ `no_erp_site`.
 */
export async function provisionMembership(membershipId: string): Promise<ProvisionResult> {
  const membership = await db.membership.findUnique({
    where: { id: membershipId },
    include: { user: { select: { email: true, fullName: true } } },
  })
  if (!membership) throw new Error(`Membership ${membershipId} یافت نشد`)

  // VIEWER تأمین نمی‌شود
  const roles = erpRolesForWorkspaceRole(membership.role, membership.pmManager)
  if (roles.length === 0) return 'skipped_viewer'

  // بررسی وجود ErpSiteLink
  let client: ErpClient
  try {
    client = await getErpSite(membership.workspaceId)
  } catch (err) {
    if (err instanceof ErpSiteNotLinkedError) return 'no_erp_site'
    throw err
  }

  // بررسی وجود ErpUserLink فعال (idempotency). کاربر از قبل تأمین‌شده هنوز هم
  // باید نقش‌هایش هم‌تراز بماند — نقش workspace یا `pmManager` می‌تواند بعداً
  // عوض شود (کارت ۱۲) و این تنها مسیری است که آن تغییر به ERP می‌رسد. کلید
  // دوباره صادر نمی‌شود — فقط نقش‌ها روی User موجود هم‌تراز می‌شوند.
  const existingLink = await db.erpUserLink.findUnique({ where: { membershipId } })
  if (existingLink && existingLink.revokedAt === null) {
    await client.update('User', existingLink.erpUser, {
      enabled: 1,
      roles: roles.map((role) => ({ role })),
    })
    return 'already_active'
  }

  const email = erpEmail(membership.user.email, membershipId)
  const firstName = membership.user.fullName ?? email.split('@')[0]

  const { erpUser, apiKey, apiSecret } = await ensureErpUser(client, email, firstName, membershipId, roles)

  // upsert ردیف ErpUserLink (secret رمزشده)
  await db.erpUserLink.upsert({
    where: { membershipId },
    update: {
      erpUser,
      apiKey,
      apiSecretEnc: encryptTenantToken(apiSecret),
      provisionedAt: new Date(),
      revokedAt: null,
    },
    create: {
      membershipId,
      erpUser,
      apiKey,
      apiSecretEnc: encryptTenantToken(apiSecret),
    },
  })

  return 'provisioned'
}

/**
 * لغو: User را در ERPNext غیرفعال کن و `revokedAt` را ثبت کن.
 * خطای ERP (502/timeout) لغو را در smart-org نمی‌شکند — `revokedAt` ثبت می‌شود
 * و خطا لاگ می‌شود.
 */
export async function revokeMembership(membershipId: string): Promise<void> {
  const link = await db.erpUserLink.findUnique({ where: { membershipId } })
  if (!link || link.revokedAt !== null) return // قبلاً لغو شده یا وجود ندارد

  // تلاش برای غیرفعال‌سازی در ERPNext
  try {
    const membership = await db.membership.findUnique({
      where: { id: membershipId },
      select: { workspaceId: true },
    })
    if (membership) {
      const client = await getErpSite(membership.workspaceId)
      // بررسی وجود user قبل از PUT (جلوی 404 را بگیرد)
      try {
        await client.update('User', link.erpUser, { enabled: 0 })
      } catch (erpErr) {
        if (!(erpErr instanceof ErpNotFoundError)) {
          // 502/timeout لاگ می‌شود ولی لغو را نمی‌شکند
          console.error(
            `[lib/pm/provision-user] خطای ERPNext هنگام غیرفعال‌سازی کاربر ${link.erpUser}:`,
            erpErr instanceof Error ? erpErr.message : String(erpErr),
          )
        }
      }
    }
  } catch (err) {
    if (!(err instanceof ErpSiteNotLinkedError)) {
      console.error(
        `[lib/pm/provision-user] خطا در اتصال به سایت ERPNext هنگام لغو membership ${membershipId}:`,
        err instanceof Error ? err.message : String(err),
      )
    }
    // بی ErpSiteLink یا خطا ⇒ revokedAt را همین‌جا ثبت می‌کنیم
  }

  // ثبت revokedAt در هر صورت
  await db.erpUserLink.update({
    where: { membershipId },
    data: { revokedAt: new Date() },
  })
}
