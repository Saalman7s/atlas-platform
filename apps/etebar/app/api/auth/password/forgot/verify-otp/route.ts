import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { forgotPasswordVerifyOtpSchema } from '@/lib/validations/personnel-auth'
import { verifyOTP, issueResetToken } from '@/lib/otp'

/**
 * POST /api/auth/password/forgot/verify-otp
 * تایید کد پیامکی — در صورت موفقیت یک resetToken کوتاه‌مدت برای مرحله‌ی تعیین رمز جدید برمی‌گرداند
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = forgotPasswordVerifyOtpSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { phone, otpCode } = parsed.data

  const user = await db.user.findFirst({ where: { phone } })
  if (!user) return jsonError('کاربری با این شماره موبایل یافت نشد', 404)

  const result = await verifyOTP(phone, otpCode)
  if (!result.ok) return jsonError(result.error, 400)

  const resetToken = issueResetToken(phone)
  return NextResponse.json({ success: true, resetToken })
}
