import { requireAuth, type CurrentUser } from '@/lib/current-user'
import { Role } from '@/lib/db'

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
  if (user.role === Role.SUPERADMIN) return { user, tenantId: null }
  if (!user.tenantId) throw new Error('FORBIDDEN: کاربر بدون مستأجر معتبر')
  return { user, tenantId: user.tenantId }
}

/**
 * tenantId نهایی برای یک کوئری را برمی‌گرداند. برای نقش‌های غیر SUPERADMIN همیشه tenantId خودشان است
 * (requestedTenantId نادیده گرفته می‌شود مگر با tenantId جلسه یکی باشد). SUPERADMIN می‌تواند هر
 * tenantId معتبری را با requestedTenantId انتخاب کند.
 */
export async function requireTenantId(requestedTenantId?: string): Promise<string> {
  const { user, tenantId } = await getTenantScope()
  if (tenantId !== null) {
    if (requestedTenantId && requestedTenantId !== tenantId) throw new Error('FORBIDDEN: مستأجر نامعتبر')
    return tenantId
  }
  if (!requestedTenantId) throw new Error('BAD_REQUEST: tenantId الزامی است')
  void user
  return requestedTenantId
}
