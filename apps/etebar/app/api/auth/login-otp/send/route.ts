import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { loginOtpSendSchema } from '@/lib/validations/personnel-auth'
import { sendOTP } from '@/lib/otp'
import { getSignInBlock } from '@/lib/personnel/attendance'

/**
 * POST /api/auth/login-otp/send
 * ارسال OTP برای لاگین (بدون رمز عبور) — تایید نهایی توسط provider "otp" در NextAuth
 * (packages/core/auth/lib/auth.ts) انجام می‌شود، این route فقط پیامک را ارسال می‌کند.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = loginOtpSendSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { phone } = parsed.data

  const user = await db.user.findFirst({ where: { phone } })
  if (!user) return jsonError('کاربری با این شماره موبایل یافت نشد', 404)
  if (!user.isActive) return jsonError('حساب کاربری غیرفعال است', 403)
  const block = await getSignInBlock(user)
  if (block) return NextResponse.json({ success: false, error: block.message, reason: block.reason }, { status: block.code })

  const result = await sendOTP(phone)
  if (!result.ok) return jsonError(result.error, 400)

  return NextResponse.json({ success: true, expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString() })
}
