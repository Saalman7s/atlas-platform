import { requireAuth, type CurrentUser } from '@/lib/current-user'
import { resolveRequestedTenantId, resolveTenantScope } from '@atlas/hosting/core'

export type TenantScope = {
  user: CurrentUser
  /** null فقط برای SUPERADMIN؛ یعنی دسترسی فرا-سازمانی */
  tenantId: string | null
}

/**
 * برای Route Handlerها: کاربر را احراز هویت می‌کند و tenantId جلسه را برمی‌گرداند.
 * SUPERADMIN با tenantId=null فرا-سازمانی است؛ بقیه‌ی نقش‌ها همیشه tenantId خودشان را دارند.
 */
export async function getTenantScope(): Promise<TenantScope> {
  const user = await requireAuth()
  return { user, tenantId: resolveTenantScope(user.role, user.tenantId).tenantId }
}

/**
 * tenantId نهایی برای یک کوئری را برمی‌گرداند. برای نقش‌های غیر SUPERADMIN همیشه tenantId خودشان است
 * (requestedTenantId نادیده گرفته می‌شود مگر با tenantId جلسه یکی باشد). SUPERADMIN می‌تواند هر
 * tenantId معتبری را با requestedTenantId انتخاب کند.
 */
export async function requireTenantId(requestedTenantId?: string): Promise<string> {
  const user = await requireAuth()
  return resolveRequestedTenantId(user.role, user.tenantId, requestedTenantId)
}
