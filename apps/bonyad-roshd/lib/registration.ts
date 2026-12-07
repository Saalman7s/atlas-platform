import { randomInt } from 'node:crypto'
import { createAppSMSProvider } from '@atlas/sms'
import { smsConfigManager } from '@atlas/sms'
import { db } from '@/lib/db'

import './sms-config'

const OTP_LIFETIME_MS = 5 * 60 * 1000
const MAX_OTP_ATTEMPTS = 3
const MAX_OTP_PER_HOUR = 5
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

export async function sendRegistrationOtp(mobile: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const recent = await db.oTP.count({ where: { mobile, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } })
  if (recent >= MAX_OTP_PER_HOUR) return { ok: false, message: 'درخواست‌های این شماره بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.' }

  const code = String(randomInt(100000, 1000000))
  const expiresAt = new Date(Date.now() + OTP_LIFETIME_MS)
  await db.oTP.create({ data: { mobile, code, expiresAt } })

  const provider = createAppSMSProvider('bonyad-roshd')
  if (!provider) return { ok: false, message: 'سرویس پیامک تنظیم نشده است.' }
  const config = smsConfigManager.getAppConfig('bonyad-roshd')
  if (!config?.devMode && !config?.templateId) return { ok: false, message: 'قالب پیامک ورود تنظیم نشده است.' }
  const result = await provider.sendOTP({ mobile, code })
  if (!result.success) return { ok: false, message: result.error || 'ارسال پیامک انجام نشد.' }
  return { ok: true }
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
