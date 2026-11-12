// app/api/users/[id] — edit a membership (role/staffCode/jobTitle/isActive)
// or reset its user's password.  `id` = Membership.id, NOT User.id.
// Guard rails:
//   • Nobody can demote or deactivate the last active OWNER.
//   • ADMIN cannot create or promote anyone to OWNER.
import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { currentUser } from '@/lib/current-user'
import { db, WorkspaceRole } from '@/lib/db'
import { revokeMembership, provisionMembership } from '@/lib/pm/provision-user'

export const dynamic = 'force-dynamic'

const MANAGER_ROLES: WorkspaceRole[] = [WorkspaceRole.OWNER, WorkspaceRole.ADMIN]

function err(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status })
}

async function countActiveOwners(workspaceId: string): Promise<number> {
  return db.membership.count({
    where: { workspaceId, role: WorkspaceRole.OWNER, isActive: true },
  })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)
  if (!viewer.workspaceId) return err('محیط کاری مشخص نشده', 400)
  if (!viewer.role || !MANAGER_ROLES.includes(viewer.role)) {
    return err('فقط مالک یا ادمین محیط کاری می‌توانند کاربران را ویرایش کنند', 403)
  }

  const { id } = await params

  // Load the target membership — must belong to viewer's workspace
  const target = await db.membership.findFirst({
    where: { id, workspaceId: viewer.workspaceId },
    include: { user: { select: { id: true } } },
  })
  if (!target) return err('عضو یافت نشد', 404)

  // Viewer cannot edit their own membership via this route
  if (target.id === viewer.membershipId) {
    return err('نمی‌توانید اطلاعات خود را از این بخش ویرایش کنید', 400)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return err('داده نامعتبر', 422)
  }

  const b = body as Record<string, unknown>

  // ── Reset password ──────────────────────────────────────────────────────────
  if ('password' in b) {
    const password = (b.password as string | undefined) ?? ''
    if (password.length < 6) return err('رمز عبور باید حداقل ۶ کاراکتر باشد', 422)
    const hash = await bcrypt.hash(password, 10)
    await db.user.update({ where: { id: target.user.id }, data: { passwordHash: hash } })
    return NextResponse.json({ success: true })
  }

  // ── Deactivate / reactivate ─────────────────────────────────────────────────
  if ('isActive' in b) {
    const isActive = Boolean(b.isActive)
    if (!isActive && target.role === WorkspaceRole.OWNER) {
      const ownerCount = await countActiveOwners(viewer.workspaceId)
      if (ownerCount <= 1) {
        return err('نمی‌توان آخرین مالک فعال محیط کاری را غیرفعال کرد', 403)
      }
    }
    const updated = await db.membership.update({
      where: { id },
      data: { isActive },
      select: { id: true, isActive: true, role: true },
    })
    // ERP hook: بی ErpSiteLink ⇒ بی‌صدا هیچ؛ خطای ERP لاگ می‌شود ولی پاسخ را نمی‌شکند
    try {
      if (isActive) {
        await provisionMembership(id)
      } else {
        await revokeMembership(id)
      }
    } catch (erpErr) {
      console.error('[api/users/[id]] خطای ERP در hook isActive:', erpErr instanceof Error ? erpErr.message : erpErr)
    }
    return NextResponse.json({ success: true, data: updated })
  }

  // ── Edit role / jobTitle / staffCode / pmManager ────────────────────────────
  const role = b.role as WorkspaceRole | undefined
  const jobTitle = b.jobTitle !== undefined ? ((b.jobTitle as string | null)?.trim() || null) : undefined
  const staffCode = b.staffCode !== undefined ? ((b.staffCode as string | null)?.trim() || null) : undefined
  // کارت ۱۲ — دسترسی مدیریت پروژه، جدا از نقش workspace. فقط OWNER/ADMIN این
  // route را صدا می‌زنند (گیت بالای تابع)، پس تیک «فقط OWNER/ADMIN» خودش برقرار است.
  const pmManager = b.pmManager !== undefined ? Boolean(b.pmManager) : undefined

  if (role !== undefined) {
    if (!Object.values(WorkspaceRole).includes(role)) return err('نقش نامعتبر است', 422)

    // ADMIN cannot promote to OWNER
    if (viewer.role === WorkspaceRole.ADMIN && role === WorkspaceRole.OWNER) {
      return err('ادمین نمی‌تواند نقش مالک را به کسی بدهد', 403)
    }

    // Guard: cannot demote the last active OWNER
    if (target.role === WorkspaceRole.OWNER && role !== WorkspaceRole.OWNER) {
      const ownerCount = await countActiveOwners(viewer.workspaceId)
      if (ownerCount <= 1) {
        return err('نمی‌توان آخرین مالک فعال محیط کاری را تنزل رتبه داد', 403)
      }
    }
  }

  // staffCode uniqueness within workspace (excluding current membership)
  if (staffCode) {
    const conflict = await db.membership.findFirst({
      where: { workspaceId: viewer.workspaceId, staffCode, NOT: { id } },
    })
    if (conflict) return err('این کد پرسنلی قبلاً استفاده شده است', 409)
  }

  const data: Record<string, unknown> = {}
  if (role !== undefined) data.role = role
  if (jobTitle !== undefined) data.jobTitle = jobTitle
  if (staffCode !== undefined) data.staffCode = staffCode
  if (pmManager !== undefined) data.pmManager = pmManager

  if (Object.keys(data).length === 0) {
    return err('هیچ تغییری ارسال نشد', 422)
  }

  const updated = await db.membership.update({
    where: { id },
    data,
    select: {
      id: true,
      role: true,
      isActive: true,
      staffCode: true,
      jobTitle: true,
      joinedAt: true,
      pmManager: true,
      user: { select: { id: true, fullName: true, mobile: true } },
    },
  })

  // ERP role sync: نقش workspace یا پرچم pmManager عوض شده باشد، نقش‌های
  // ERPNext باید هم‌تراز شوند. خطای ERP ذخیره‌ی خودِ عضو را نمی‌شکند — در پاسخ
  // گزارش می‌شود تا UI هشدار بدهد (کارت ۱۲).
  let pmSyncError: string | undefined
  if (role !== undefined || pmManager !== undefined) {
    try {
      await provisionMembership(id)
    } catch (erpErr) {
      pmSyncError = erpErr instanceof Error ? erpErr.message : String(erpErr)
      console.error('[api/users/[id]] خطای همگام‌سازی نقش ERP:', pmSyncError)
    }
  }

  return NextResponse.json({ success: true, data: updated, ...(pmSyncError ? { pmSyncError } : {}) })
}
