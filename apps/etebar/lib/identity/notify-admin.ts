/**
 * اعلان مدیر برای خطاهای پیکربندی زحل (توکن/IP/شارژ) — سند IDENTITY_VERIFICATION.md §۷.۲.
 * این‌ها مشکل کاربر نیستند (کاربر «سامانه در دسترس نیست» می‌بیند)، ولی مدیر باید مطلع شود —
 * حداکثر یک اعلان در ساعت برای هر کد خطا، تا اسپم نشود.
 */
import { db } from '@/lib/db'
import type { KycErrorCode } from '@atlas/kyc'

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN'] as const

/** این کدها مشکل کسب‌وکاری کاربر نیستند — نشانهٔ توکن/IP/شارژ اشتباه‌اند */
export const CONFIG_ERROR_CODES: readonly KycErrorCode[] = ['UNAUTHORIZED', 'FORBIDDEN', 'INSUFFICIENT_CREDIT', 'BAD_RESPONSE']

export async function notifyAdminsOfConfigError(errorCode: KycErrorCode, message: string): Promise<void> {
  const title = `خطای پیکربندی سرویس احراز هویت (${errorCode})`
  const since = new Date(Date.now() - 60 * 60 * 1000)

  const recent = await db.notification.findFirst({ where: { type: 'SYSTEM', title, createdAt: { gte: since } } })
  if (recent) return

  const admins = await db.user.findMany({
    where: { role: { in: [...ADMIN_ROLES] }, isActive: true },
    select: { id: true },
  })
  if (admins.length === 0) return

  await db.notification.createMany({
    data: admins.map((admin) => ({
      userId: admin.id,
      type: 'SYSTEM' as const,
      title,
      message: `سرویس احراز هویت زحل خطای «${errorCode}» برگرداند: ${message} — توکن، شارژ کیف پول و IP خروجی سرور را بررسی کنید.`,
      priority: 'HIGH' as const,
    })),
  })
}
