// سرپرست کارمند دفتر (STAFF) تعریف می‌کند و دسترسی‌هایش را تک‌تک انتخاب می‌کند — الگوی
// ساخت کاربر از apps/vakil-yar/lib/team/team-service.ts کپی شده (User + Membership مستقیم،
// رمز عبور مستقیم بدون OTP)، با یک تفاوت: STAFF عضو grantOnlyRoles موتور دسترسی است
// (rجوع به lib/auth/plans.ts) پس هیچ Subscription/planKey ندارد — فقط PermissionGrant.
import bcrypt from 'bcryptjs'
import { RoleKey } from '@/lib/db'
import { db } from '@/lib/db'
import { planModel } from '@/lib/auth/capabilities'
import type { CurrentUser } from '@/lib/current-user'
import { can } from '@/lib/current-user'

const VALID_CAPABILITIES = new Set<string>(planModel.capabilities.map((c) => c.key))

/** فقط قابلیت‌هایی که واقعاً در موتور دسترسی تعریف شده‌اند — ورودی کلاینت را کور تأیید نمی‌کنیم */
function sanitizeCapabilities(capabilities: string[]): string[] {
  return [...new Set(capabilities.filter((c) => VALID_CAPABILITIES.has(c)))]
}

export type CreateStaffInput = {
  fullName: string
  mobile: string
  password: string
  capabilities: string[]
}

/** لیست کارکنان (STAFF) مؤسسه به‌همراه دسترسی‌های فعلی هرکدام */
export async function listStaff(user: CurrentUser, tenantId: string) {
  if (!(await can(user, 'staff.manage'))) throw new Error('FORBIDDEN')

  return db.membership.findMany({
    where: { tenantId, roleKey: RoleKey.STAFF },
    include: {
      user: { select: { id: true, fullName: true, mobile: true, active: true } },
      permissionGrants: { select: { capability: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

/** فقط سرپرست (staff.manage) — کاربر جدید + عضویت STAFF + PermissionGrant برای هر قابلیت انتخابی */
export async function createStaff(user: CurrentUser, tenantId: string, input: CreateStaffInput) {
  if (!(await can(user, 'staff.manage'))) throw new Error('FORBIDDEN')

  const existing = await db.user.findUnique({ where: { mobile: input.mobile } })
  if (existing) throw new Error('MOBILE_TAKEN')

  const capabilities = sanitizeCapabilities(input.capabilities)
  const passwordHash = await bcrypt.hash(input.password, 10)

  const newUser = await db.user.create({
    data: { mobile: input.mobile, fullName: input.fullName, passwordHash },
  })
  const membership = await db.membership.create({
    data: { userId: newUser.id, tenantId, roleKey: RoleKey.STAFF },
  })
  // STAFF عضو grantOnlyRoles است — هیچ Subscription/planKey برایش ساخته نمی‌شود
  // (basePlanForRole برای این نقش undefined برمی‌گرداند، رجوع به lib/team/team-service.ts
  // برای مقایسه با الگوی TRAINEE که planKey دارد).
  if (capabilities.length) {
    await db.permissionGrant.createMany({
      data: capabilities.map((capability) => ({ membershipId: membership.id, capability })),
    })
  }

  return { user: newUser, membership, capabilities }
}

/**
 * جایگزینی کامل فهرست دسترسی‌های یک کارمند با فهرست جدید (چک‌باکس‌های صفحه به‌طور کامل
 * وضعیت مطلوب را می‌فرستند، نه یک دلتا).
 */
export async function updateStaffGrants(
  user: CurrentUser,
  tenantId: string,
  membershipId: string,
  capabilities: string[],
) {
  if (!(await can(user, 'staff.manage'))) throw new Error('FORBIDDEN')

  const membership = await db.membership.findUnique({ where: { id: membershipId } })
  if (!membership || membership.tenantId !== tenantId || membership.roleKey !== RoleKey.STAFF) {
    throw new Error('NOT_FOUND')
  }

  const next = sanitizeCapabilities(capabilities)

  await db.$transaction([
    db.permissionGrant.deleteMany({
      where: { membershipId, capability: next.length ? { notIn: next } : undefined },
    }),
    ...next.map((capability) =>
      db.permissionGrant.upsert({
        where: { membershipId_capability: { membershipId, capability } },
        create: { membershipId, capability },
        update: {},
      }),
    ),
  ])

  return next
}
