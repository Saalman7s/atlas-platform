import { getServerSession } from 'next-auth/next'
import { forbidden, redirect } from 'next/navigation'
import { hasCapability } from '@atlas/entitlements'
import { authOptions } from '@/lib/auth'
import { db, RoleKey } from '@/lib/db'
import { type Capability, planModel } from '@/lib/auth/capabilities'

export type PlatformRole = 'SUPER_ADMIN' | 'ADMIN' | 'SUPPORT'

export type CurrentUser = {
  id: string
  name: string
  mobile: string
  // کاربر مدیریت پلتفرم (PlatformAdmin) عضو هیچ Tenantی نیست — این فیلدها nullable هستند.
  tenantId?: string
  membershipId?: string
  roleKey?: RoleKey
  planKey?: string
  // مجموعه‌ی قابلیت‌های محاسبه‌شده‌ی کاربر — در lib/auth.ts هنگام ساخت سشن پر می‌شود (سرور)
  // تا سایدبار (کلاینت) بتواند بدون async/DB call چک کند. رجوع به sidebar-menu.tsx.
  capabilities?: string[]
  isPlatformAdmin: boolean
  platformRole?: PlatformRole
}

export async function currentUser(): Promise<CurrentUser | null> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  // JWT سشن تا ۳۰ روز معتبر می‌ماند؛ اگر کاربر از دیتابیس حذف/ری‌سید شده باشد (مثلاً در dev)
  // شناسه‌ی داخل توکن دیگر معتبر نیست. بدون این چک، اولین write که userId را FK می‌کند
  // (مثل ساخت پیش‌نویس رزومه) با PrismaClientKnownRequestError کرش می‌کند.
  const exists = await db.user.findUnique({ where: { id: session.user.id }, select: { id: true } })
  if (!exists) return null
  return session.user as unknown as CurrentUser
}

export async function requireAuth(): Promise<CurrentUser> {
  const user = await currentUser()
  if (!user) redirect('/login')
  return user
}

export async function requireRole(roles: RoleKey[]): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!user.roleKey || !roles.includes(user.roleKey)) throw new Error('FORBIDDEN')
  return user
}

/** فقط برای PlatformAdmin (مستقل از Tenant) — رجوع به lib/auth/platform-admin.ts */
export async function requirePlatformAdmin(): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!user.isPlatformAdmin) throw new Error('FORBIDDEN')
  return user
}

/**
 * برای STAFF از PermissionGrant دیتابیس می‌خواند (دسترسی سفارشی سرپرست)؛ برای سه نقش
 * دیگر از موتور طرح lib/auth/plans.ts (@atlas/entitlements) — هیچ‌جای دیگری نباید
 * `planKey === 'golden'` بنویسد.
 */
export async function can(user: CurrentUser, capability: Capability): Promise<boolean> {
  if (!user.roleKey) return false // PlatformAdmin بدون Tenant — موتور طرح تنانتی برایش معنا ندارد
  if (user.roleKey === RoleKey.STAFF) {
    const grant = await db.permissionGrant.findUnique({
      where: { membershipId_capability: { membershipId: user.membershipId!, capability } },
    })
    return hasCapability(
      planModel,
      { roleKey: user.roleKey, planKey: '', customGrants: grant ? [capability] : [] },
      capability,
    )
  }
  if (!user.planKey) return false
  return hasCapability(planModel, { roleKey: user.roleKey, planKey: user.planKey }, capability)
}

export async function requireCapability(capability: Capability): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!(await can(user, capability))) throw new Error('FORBIDDEN')
  return user
}

/**
 * برای Route Handlerها: کاربر را احراز هویت می‌کند و tenantId را همیشه از سشن برمی‌گرداند —
 * هیچ endpointی حق ندارد tenantId را از body/query بخواند (PROJECT_CONTEXT §۶، قاعده‌ی ۱).
 */
export async function requireTenant(): Promise<{ user: CurrentUser; tenantId: string }> {
  const user = await requireAuth()
  if (!user.tenantId) throw new Error('FORBIDDEN') // PlatformAdmin عضو هیچ Tenantی نیست
  return { user, tenantId: user.tenantId }
}

/* ── نسخه‌های مخصوص صفحه ─────────────────────────────────────────────────────
 *
 * دو خانواده‌ی گیت داریم و عمداً از هم جدا هستند:
 *
 *   • `requireTenant`/`requireCapability` بالا **برای Route Handlerها**ست و
 *     `FORBIDDEN` پرت می‌کند، چون هر route آن را می‌گیرد و ۴۰۳ برمی‌گرداند.
 *   • نسخه‌های `...Page` زیر **برای Server Componentهای صفحه**اند و `forbidden()`
 *     صدا می‌زنند تا `app/forbidden.tsx` رندر شود.
 *
 * چرا صفحه نمی‌تواند از همان نسخه‌ی پرت‌کننده استفاده کند: React در production پیام
 * خطای Server Component را حذف می‌کند و فقط یک digest می‌دهد، پس هیچ `error.tsx`ای
 * نمی‌تواند «نداشتن دسترسی» را از «خطای واقعی سرور» تشخیص دهد و کاربر
 * «A server error occurred» می‌گیرد — همان چیزی که روی تولید در /dashboard/cases
 * دیده شد (digest 2055084123). `forbidden()` مرز جداگانه دارد و به پیام وابسته نیست.
 *
 * ⚠️ `forbidden()` فقط در صفحه/لایه کار می‌کند، نه در Route Handler. این دو را
 *    جابه‌جا نکن.
 */

/** برای صفحه‌ها — کاربر بدون Tenant (مثلاً PlatformAdmin) صفحه‌ی «دسترسی ندارید» می‌بیند */
export async function requireTenantPage(): Promise<{ user: CurrentUser; tenantId: string }> {
  const user = await requireAuth()
  if (!user.tenantId) forbidden()
  return { user, tenantId: user.tenantId }
}

/** برای صفحه‌ها — نبودِ هر یک از قابلیت‌های داده‌شده صفحه‌ی «دسترسی ندارید» می‌دهد */
export async function requireAnyCapabilityPage(
  capabilities: Capability[],
): Promise<CurrentUser> {
  const user = await requireAuth()
  for (const capability of capabilities) {
    if (await can(user, capability)) return user
  }
  forbidden()
}
