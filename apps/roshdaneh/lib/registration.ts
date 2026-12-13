import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import { createAppSMSProvider, smsConfigManager } from '@atlas/sms'
import { db } from '@/lib/db'

import './sms-config'

const OTP_LIFETIME_MS = 5 * 60 * 1000
const MAX_OTP_ATTEMPTS = 3
const MAX_OTP_PER_HOUR = 5
export const REGISTRATION_VERIFICATION_COOKIE = 'bonyad_registration_verified'
export const REGISTRATION_VERIFICATION_TTL_SECONDS = 10 * 60
const iranMobile = /^09\d{9}$/

export function normalizeMobile(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const digits = value.trim()
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\s()-]/g, '').replace(/^\+98/, '0').replace(/^0098/, '0')
  return iranMobile.test(digits) ? digits : null
}

export function normalizeDigits(value: unknown): string | null {
  if (typeof value !== 'string') return null
  return value.replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
}

function registrationTokenSecret(): string {
  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) throw new Error('NEXTAUTH_SECRET تنظیم نشده است')
  return secret
}

export function issueRegistrationVerificationToken(mobile: string, otpId: string): string {
  const expiresAt = Date.now() + REGISTRATION_VERIFICATION_TTL_SECONDS * 1000
  const payload = Buffer.from(`${mobile}:${otpId}:${expiresAt}`).toString('base64url')
  const signature = createHmac('sha256', registrationTokenSecret()).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

function issuePasswordResetToken(mobile: string, otpId: string, expiresAt: number): string {
  const payload = Buffer.from(`password-reset:${mobile}:${otpId}:${expiresAt}`).toString('base64url')
  const signature = createHmac('sha256', registrationTokenSecret()).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function readPasswordResetToken(token: unknown) {
  if (typeof token !== 'string') return null
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null
  const expected = createHmac('sha256', registrationTokenSecret()).update(payload).digest('base64url')
  const actualBytes = Buffer.from(signature)
  const expectedBytes = Buffer.from(expected)
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null

  const decoded = Buffer.from(payload, 'base64url').toString('utf8')
  const [purpose, mobile, otpId, expiresAtRaw] = decoded.split(':')
  const expiresAt = Number(expiresAtRaw)
  if (purpose !== 'password-reset' || !normalizeMobile(mobile) || !otpId || !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return null
  return { mobile, otpId, expiresAt }
}

export function readRegistrationVerificationToken(token: string | undefined) {
  if (!token) return null
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null
  const expected = createHmac('sha256', registrationTokenSecret()).update(payload).digest('base64url')
  const actualBytes = Buffer.from(signature)
  const expectedBytes = Buffer.from(expected)
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null

  const decoded = Buffer.from(payload, 'base64url').toString('utf8')
  const [mobile, otpId, expiresAtRaw] = decoded.split(':')
  const expiresAt = Number(expiresAtRaw)
  if (!normalizeMobile(mobile) || !otpId || !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return null
  return { mobile, otpId, expiresAt }
}

export async function sendRegistrationOtp(mobile: string): Promise<{ ok: true } | { ok: false; status: 429 | 502 | 503; message: string }> {
  const config = smsConfigManager.getAppConfig('bonyad-roshd')
  if (!config) return { ok: false, status: 503, message: 'پیکربندی سرویس ارسال کد تأیید پیدا نشد.' }
  if (!config.devMode && (!config.apiKey || !config.botId)) {
    return { ok: false, status: 503, message: 'کلید دسترسی و شناسهٔ ربات سفیر بله تنظیم نشده‌اند.' }
  }

  const recent = await db.oTP.count({ where: { mobile, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } })
  if (recent >= MAX_OTP_PER_HOUR) return { ok: false, status: 429, message: 'درخواست‌های این شماره بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.' }

  const code = String(randomInt(100000, 1000000))
  const expiresAt = new Date(Date.now() + OTP_LIFETIME_MS)
  await db.oTP.create({ data: { mobile, code, expiresAt } })

  if (config.devMode) {
    console.info(`[bonyad-roshd][otp][dev] ${mobile}: ${code}`)
    return { ok: true }
  }

  try {
    const provider = createAppSMSProvider('bonyad-roshd')
    if (!provider) return { ok: false, status: 503, message: 'سرویس سفیر بله در دسترس نیست.' }
    const result = await provider.sendOTP({ mobile, code })
    if (!result.success) return { ok: false, status: 502, message: result.error || 'ارسال کد از طریق بله انجام نشد.' }
    return { ok: true }
  } catch (error) {
    return { ok: false, status: 503, message: error instanceof Error ? error.message : 'پیکربندی سفیر بله معتبر نیست.' }
  }
}

export async function sendPasswordResetOtp(mobile: string): Promise<{ ok: true } | { ok: false; status: 429 | 502 | 503; message: string }> {
  const config = smsConfigManager.getAppConfig('bonyad-roshd')
  if (!config) return { ok: false, status: 503, message: 'پیکربندی سرویس ارسال کد تأیید پیدا نشد.' }
  if (!config.devMode && (!config.apiKey || !config.botId)) {
    return { ok: false, status: 503, message: 'کلید دسترسی و شناسهٔ ربات سفیر بله تنظیم نشده‌اند.' }
  }

  const recent = await db.oTP.count({ where: { mobile, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } })
  if (recent >= MAX_OTP_PER_HOUR) return { ok: false, status: 429, message: 'درخواست‌های این شماره بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.' }

  const code = String(randomInt(100000, 1000000))
  const expiresAt = new Date(Date.now() + OTP_LIFETIME_MS)
  await db.oTP.create({ data: { mobile, code, expiresAt } })

  if (config.devMode) {
    console.info(`[bonyad-roshd][otp][dev] ${mobile}: ${code}`)
    return { ok: true }
  }

  try {
    const provider = createAppSMSProvider('bonyad-roshd')
    if (!provider) return { ok: false, status: 503, message: 'سرویس سفیر بله در دسترس نیست.' }
    const result = await provider.sendOTP({ mobile, code })
    if (!result.success) return { ok: false, status: 502, message: result.error || 'ارسال کد از طریق بله انجام نشد.' }
    return { ok: true }
  } catch (error) {
    return { ok: false, status: 503, message: error instanceof Error ? error.message : 'پیکربندی سفیر بله معتبر نیست.' }
  }
}

export async function verifyRegistrationOtp(mobile: string, code: string) {
  const otp = await db.oTP.findFirst({ where: { mobile, isUsed: false }, orderBy: { createdAt: 'desc' } })
  if (!otp) return { ok: false as const, message: 'کد معتبر پیدا نشد؛ کد تازه بگیرید.' }
  if (otp.expiresAt < new Date()) return { ok: false as const, message: 'مهلت کد پایان یافته؛ کد تازه بگیرید.' }
  if (otp.attempts >= MAX_OTP_ATTEMPTS) return { ok: false as const, message: 'تعداد تلاش‌ها تمام شده؛ کد تازه بگیرید.' }
  if (otp.code !== code) {
    await db.oTP.update({ where: { id: otp.id }, data: { attempts: { increment: 1 } } })
    return { ok: false as const, message: 'کد واردشده درست نیست.' }
  }
  return { ok: true as const, otpId: otp.id }
}


export async function verifyPasswordResetOtp(mobile: string, code: string) {
  const otp = await db.oTP.findFirst({ where: { mobile, isUsed: false }, orderBy: { createdAt: 'desc' } })
  if (!otp) return { ok: false as const, message: 'کد معتبر پیدا نشد؛ کد تازه بگیرید.' }
  const now = new Date()
  if (otp.expiresAt <= now) return { ok: false as const, message: 'مهلت کد پایان یافته؛ کد تازه بگیرید.' }
  if (otp.attempts >= MAX_OTP_ATTEMPTS) return { ok: false as const, message: 'تعداد تلاش‌ها تمام شده؛ کد تازه بگیرید.' }
  const usableOtp = { id: otp.id, mobile, isUsed: false, attempts: { lt: MAX_OTP_ATTEMPTS }, expiresAt: { gt: now } }
  if (otp.code !== code) {
    await db.oTP.updateMany({ where: usableOtp, data: { attempts: { increment: 1 } } })
    return { ok: false as const, message: 'کد واردشده درست نیست.' }
  }
  const expiresAt = now.getTime() + REGISTRATION_VERIFICATION_TTL_SECONDS * 1000
  const resetToken = issuePasswordResetToken(mobile, otp.id, expiresAt)
  const consumed = await db.oTP.updateMany({
    where: { ...usableOtp, code },
    data: { isUsed: true, expiresAt: new Date(expiresAt) },
  })
  if (!consumed.count) return { ok: false as const, message: 'کد معتبر پیدا نشد؛ کد تازه بگیرید.' }
  return { ok: true as const, resetToken }
}
