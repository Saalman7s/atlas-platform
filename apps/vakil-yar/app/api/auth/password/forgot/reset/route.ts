import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { forgotPasswordResetSchema } from '@/lib/validations/auth'
import { verifyResetToken } from '@/lib/otp'

/**
 * POST /api/auth/password/forgot/reset
 * Source: apps/etebar/app/api/auth/password/forgot/reset/route.ts
 * تعیین رمز عبور جدید — با resetToken صادرشده در مرحله‌ی verify-otp
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = forgotPasswordResetSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { mobile, resetToken, password } = parsed.data

  if (!verifyResetToken(mobile, resetToken)) {
    return jsonError('نشست تایید هویت منقضی شده — لطفاً دوباره کد تایید را دریافت کنید', 401)
  }

  const user = await db.user.findUnique({ where: { mobile } })
  if (!user) return jsonError('کاربری با این شماره موبایل یافت نشد', 404)
  if (!user.active) return jsonError('حساب کاربری غیرفعال است', 403)

  const hashedPassword = await bcrypt.hash(password, 12)
  await db.user.update({ where: { id: user.id }, data: { passwordHash: hashedPassword } })

  return NextResponse.json({ success: true })
}
