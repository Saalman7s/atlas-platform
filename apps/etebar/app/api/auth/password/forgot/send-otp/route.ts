import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { forgotPasswordSendOtpSchema } from '@/lib/validations/personnel-auth'
import { sendOTP } from '@/lib/otp'

/**
 * POST /api/auth/password/forgot/send-otp
 * ارسال OTP برای شروع فرآیند فراموشی رمز عبور
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = forgotPasswordSendOtpSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { phone } = parsed.data

  const user = await db.user.findFirst({ where: { phone } })
  if (!user) return jsonError('کاربری با این شماره موبایل یافت نشد', 404)
  if (!user.isActive) return jsonError('حساب کاربری غیرفعال است', 403)

  const result = await sendOTP(phone)
  if (!result.ok) return jsonError(result.error, 400)

  return NextResponse.json({ success: true, expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString() })
}
