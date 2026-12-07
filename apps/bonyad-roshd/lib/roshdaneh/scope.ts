import { requireAuth, type CurrentUser } from '@/lib/hosting/current-user'

export interface GrowthScope {
  user: CurrentUser
  organizationId: string
}

/**
 * مرز دسترسی رشدانه+: کاربر واردشده + سازمان جاری.
 * شناسهٔ سازمان فقط از نشست خوانده می‌شود و هرگز از ورودی کاربر پذیرفته نمی‌شود.
 */
export async function getGrowthScope(): Promise<GrowthScope> {
  const user = await requireAuth()
  if (!user.tenantId) throw new Error('سازمان جاری انتخاب نشده است')
  return { user, organizationId: user.tenantId }
}
