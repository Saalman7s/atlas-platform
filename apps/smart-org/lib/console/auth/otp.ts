// عامل دوم پیامکی کنسول — کپی مستقیم الگوی apps/etebar/lib/otp.ts روی جدول OTP
// موجود (schema.prisma:98) + apps/etebar/lib/sms.ts برای اتصال به @atlas/sms.
// جواب سعید A2 (DESIGN.md §۷): پیامک، نه TOTP؛ بی وابستگی enrollment تازه.
import { createAppSMSProvider } from '@atlas/sms'
import '@/lib/sms-config'
import { db } from '@/lib/db'

const OTP_EXPIRY_MINUTES = 5
const MAX_ATTEMPTS = 3
// سقف ارسال کد (نه تلاش تأیید — آن سقف در rate-limit.ts است، روی unlock)
const MAX_SEND_PER_HOUR = 5

function generateOTPCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

let cachedProvider: ReturnType<typeof createAppSMSProvider> | null = null
function provider() {
  if (!cachedProvider) cachedProvider = createAppSMSProvider('smart-org')
  return cachedProvider
}

export type SendConsoleOtpResult = { ok: true } | { ok: false; error: string }

/** ارسال کد پیامکی کنسول به موبایل خودِ کاربر — با سقف ۵ درخواست در ساعت */
export async function sendConsoleOTP(mobile: string): Promise<SendConsoleOtpResult> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
  const recentCount = await db.oTP.count({ where: { mobile, createdAt: { gte: oneHourAgo } } })
  if (recentCount >= MAX_SEND_PER_HOUR) {
    return { ok: false, error: 'تعداد درخواست‌های کد تایید بیش از حد مجاز است — کمی بعد دوباره تلاش کنید' }
  }

  const code = generateOTPCode()
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000)
  await db.oTP.create({ data: { mobile, code, expiresAt } })

  const sms = provider()
  if (!sms) {
    // سنجیده (DESIGN.md §۲): در dev ارائه‌دهنده پیکربندی نیست ⇒ مثل etebar فقط
    // لاگ می‌کنیم، کرش نمی‌کنیم. کد از جدول OTP خوانده می‌شود، نه این لاگ —
    // باز کردن کنسول به همان سختی می‌ماند.
    console.log(`[console-otp][dev] no SMS provider configured for mobile=${mobile}`)
    return { ok: true }
  }

  const result = await sms.sendOTP({ mobile, code })
  if (!result.success) return { ok: false, error: result.error || 'خطا در ارسال پیامک' }
  return { ok: true }
}

export type VerifyConsoleOtpResult = { ok: true } | { ok: false; error: string }

/** بررسی کد پیامکی کنسول — جدیدترین کد فعال همان موبایل را چک می‌کند، یک‌بارمصرف */
export async function verifyConsoleOTP(mobile: string, code: string): Promise<VerifyConsoleOtpResult> {
  const otp = await db.oTP.findFirst({ where: { mobile, isUsed: false }, orderBy: { createdAt: 'desc' } })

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
