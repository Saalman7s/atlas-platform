// دسترسی مدیریت پلتفرم — مستقل از Tenant/Membership. رجوع به PROJECT_CONTEXT §۹ و
// docs/vakil-yar/features/RESUME_SEO.md (جریان تأیید رزومه، S1-E).
// هیچ‌جا نباید `if (platformRole === 'ADMIN')` نوشته شود — فقط canPlatformAdmin(user, capability).
import { db } from '@/lib/db'
import { requireAuth, type CurrentUser, type PlatformRole } from '@/lib/current-user'

export type PlatformCapability = 'profile.review' | 'admin.manage'

// SUPER_ADMIN و ADMIN به‌صورت پیش‌فرض همه‌ی قابلیت‌ها را دارند؛ SUPPORT فقط از
// PlatformPermissionGrant (دسترسی دستی که ADMIN/SUPER_ADMIN تعریف می‌کند).
const DEFAULT_PLATFORM_CAPABILITIES: Record<PlatformRole, Set<PlatformCapability>> = {
  SUPER_ADMIN: new Set(['profile.review', 'admin.manage']),
  ADMIN: new Set(['profile.review', 'admin.manage']),
  SUPPORT: new Set([]),
}

export async function canPlatformAdmin(user: CurrentUser, capability: PlatformCapability): Promise<boolean> {
  if (!user.isPlatformAdmin || !user.platformRole) return false
  if (DEFAULT_PLATFORM_CAPABILITIES[user.platformRole].has(capability)) return true

  const grant = await db.platformPermissionGrant.findFirst({
    where: { capability, platformAdmin: { userId: user.id } },
  })
  return !!grant
}

export async function requirePlatformCapability(capability: PlatformCapability): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!(await canPlatformAdmin(user, capability))) throw new Error('FORBIDDEN')
  return user
}
