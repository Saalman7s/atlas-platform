import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { forgotPasswordVerifyOtpSchema } from '@/lib/validations/auth'
import { verifyOTP, issueResetToken } from '@/lib/otp'

/**
 * POST /api/auth/password/forgot/verify-otp
 * Source: apps/etebar/app/api/auth/password/forgot/verify-otp/route.ts
 * تایید کد پیامکی — در صورت موفقیت یک resetToken کوتاه‌مدت برای مرحله‌ی رمز جدید برمی‌گرداند.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = forgotPasswordVerifyOtpSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { mobile, otpCode } = parsed.data

  const user = await db.user.findUnique({ where: { mobile } })
  if (!user) return jsonError('کاربری با این شماره موبایل یافت نشد', 404)

  const result = await verifyOTP(mobile, otpCode)
  if (!result.ok) return jsonError(result.error, 400)

  const resetToken = issueResetToken(mobile)
  return NextResponse.json({ success: true, resetToken })
}
