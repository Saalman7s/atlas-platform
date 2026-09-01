import { getServerSession } from 'next-auth/next'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { db, RoleKey, Tier } from '@/lib/db'
import { type Capability, roleCapabilities } from '@/lib/auth/capabilities'

export type PlatformRole = 'SUPER_ADMIN' | 'ADMIN' | 'SUPPORT'

export type CurrentUser = {
  id: string
  name: string
  mobile: string
  // کاربر مدیریت پلتفرم (PlatformAdmin) عضو هیچ Tenantی نیست — این فیلدها nullable هستند.
  tenantId?: string
  membershipId?: string
  roleKey?: RoleKey
  tier?: Tier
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
 * دیگر از ماتریس ثابت lib/auth/capabilities.ts — هیچ‌جای دیگری نباید `tier === 'PRO'` بنویسد.
 */
export async function can(user: CurrentUser, capability: Capability): Promise<boolean> {
  if (!user.roleKey || !user.tier) return false // PlatformAdmin بدون Tenant — ماتریس تنانتی برایش معنا ندارد
  if (user.roleKey === RoleKey.STAFF) {
    const grant = await db.permissionGrant.findUnique({
      where: { membershipId_capability: { membershipId: user.membershipId!, capability } },
    })
    return !!grant
  }
  return roleCapabilities(user.roleKey, user.tier).has(capability)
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
