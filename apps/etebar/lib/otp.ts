import { db } from '@/lib/db'
import { sendOTPSMS } from '@/lib/sms'

const OTP_EXPIRY_MINUTES = 5
const MAX_ATTEMPTS = 3
const MAX_REQUESTS_PER_HOUR = 5

function generateOTPCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export type SendOtpResult =
  | { ok: true }
  | { ok: false; error: string }

/** ارسال OTP جدید به یک شماره موبایل — با rate limit (حداکثر ۵ درخواست در ساعت) */
export async function sendOTP(mobile: string): Promise<SendOtpResult> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
  const recentCount = await db.oTP.count({
    where: { mobile, createdAt: { gte: oneHourAgo } },
  })
  if (recentCount >= MAX_REQUESTS_PER_HOUR) {
    return { ok: false, error: 'تعداد درخواست‌های کد تایید بیش از حد مجاز است — کمی بعد دوباره تلاش کنید' }
  }

  const code = generateOTPCode()
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000)

  await db.oTP.create({ data: { mobile, code, expiresAt } })

  const result = await sendOTPSMS(mobile, code)
  if (!result.success) {
    return { ok: false, error: result.error || 'خطا در ارسال پیامک' }
  }
  return { ok: true }
}

export type VerifyOtpResult =
  | { ok: true }
  | { ok: false; error: string }

/** بررسی صحت OTP وارد شده — جدیدترین کد فعال هر شماره را چک می‌کند */
export async function verifyOTP(mobile: string, code: string): Promise<VerifyOtpResult> {
  const otp = await db.oTP.findFirst({
    where: { mobile, isUsed: false },
    orderBy: { createdAt: 'desc' },
  })

  if (!otp) return { ok: false, error: 'کد تاییدی برای این شماره یافت نشد — ابتدا درخواست کد کنید' }
  if (otp.expiresAt < new Date()) return { ok: false, error: 'کد تایید منقضی شده است' }
  if (otp.attempts >= MAX_ATTEMPTS) return { ok: false, error: 'تعداد تلاش‌های مجاز تمام شده — کد جدید درخواست کنید' }

  if (otp.code !== code) {
    await db.oTP.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } })
    return { ok: false, error: 'کد تایید اشتباه است' }
  }

  await db.oTP.update({ where: { id: otp.id }, data: { isUsed: true } })
  return { ok: true }
}
