// Source: apps/etebar/lib/otp.ts — ارسال از per-tenant SMS provider (lib/sms-service.ts)
// به‌جای کانفیگ سراسری env-based etebar، چون مؤسسه‌ها اکانت پیامک جدا دارند (TenantSettings).
import { createHmac, timingSafeEqual } from 'crypto'
import { db } from '@/lib/db'
import { sendLoginOtpSms } from '@/lib/sms-service'

const OTP_EXPIRY_MINUTES = 5
const MAX_ATTEMPTS = 3
const MAX_REQUESTS_PER_HOUR = 5
const RESET_TOKEN_EXPIRY_MINUTES = 10

function generateOTPCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export type SendOtpResult = { ok: true } | { ok: false; error: string }

/** ارسال OTP جدید به یک شماره موبایل — با rate limit (حداکثر ۵ درخواست در ساعت) */
export async function sendOTP(tenantId: string, mobile: string): Promise<SendOtpResult> {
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

  const result = await sendLoginOtpSms(tenantId, mobile, code)
  if (!result.success) {
    return { ok: false, error: result.error || 'خطا در ارسال پیامک' }
  }
  return { ok: true }
}

export type VerifyOtpResult = { ok: true } | { ok: false; error: string }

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

function resetTokenSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) throw new Error('NEXTAUTH_SECRET تنظیم نشده است')
  return secret
}

/**
 * پس از تایید موفق OTP یک توکن کوتاه‌مدت برای مرحله‌ی تعیین رمز جدید صادر می‌کند —
 * چون verifyOTP کد را یک‌بارمصرف می‌کند و نمی‌توان همان کد را در مرحله‌ی بعد دوباره فرستاد.
 */
export function issueResetToken(mobile: string): string {
  const expiresAt = Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000
  const payload = Buffer.from(`${mobile}:${expiresAt}`).toString('base64url')
  const signature = createHmac('sha256', resetTokenSecret()).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function verifyResetToken(mobile: string, token: string): boolean {
  const [payload, signature] = (token ?? '').split('.')
  if (!payload || !signature) return false

  const expectedSignature = createHmac('sha256', resetTokenSecret()).update(payload).digest('base64url')
  const sigBuf = Buffer.from(signature)
  const expectedBuf = Buffer.from(expectedSignature)
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) return false

  const decoded = Buffer.from(payload, 'base64url').toString('utf-8')
  const [tokenMobile, expiresAtStr] = decoded.split(':')
  const expiresAt = Number(expiresAtStr)
  if (tokenMobile !== mobile) return false
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false

  return true
}
