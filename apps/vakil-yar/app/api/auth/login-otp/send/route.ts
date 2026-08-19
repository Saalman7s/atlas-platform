import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { loginOtpSendSchema } from '@/lib/validations/auth'
import { sendOTP } from '@/lib/otp'

/**
 * POST /api/auth/login-otp/send
 * Source: apps/etebar/app/api/auth/login-otp/send/route.ts
 * ارسال OTP برای لاگین — تایید نهایی توسط provider "otp" در lib/auth.ts انجام می‌شود،
 * این route فقط پیامک را (از طریق SMS provider مؤسسه‌ی خودِ کاربر) ارسال می‌کند.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = loginOtpSendSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { mobile } = parsed.data

  const user = await db.user.findUnique({
    where: { mobile },
    include: { memberships: { take: 1, orderBy: { createdAt: 'asc' } } },
  })
  if (!user) return jsonError('کاربری با این شماره موبایل یافت نشد', 404)
  if (!user.active) return jsonError('حساب کاربری غیرفعال است', 403)
  const tenantId = user.memberships[0]?.tenantId
  if (!tenantId) return jsonError('این کاربر عضو هیچ مؤسسه‌ای نیست', 400)

  const result = await sendOTP(tenantId, mobile)
  if (!result.ok) return jsonError(result.error, 400)

  return NextResponse.json({ success: true, expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString() })
}
