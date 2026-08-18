import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { forgotPasswordResetSchema } from '@/lib/validations/personnel-auth'
import { verifyResetToken } from '@/lib/otp'

/**
 * POST /api/auth/password/forgot/reset
 * تعیین رمز عبور جدید — با resetToken صادرشده در مرحله‌ی verify-otp
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = forgotPasswordResetSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { phone, resetToken, password } = parsed.data

  if (!verifyResetToken(phone, resetToken)) {
    return jsonError('نشست تایید هویت منقضی شده — لطفاً دوباره کد تایید را دریافت کنید', 401)
  }

  const user = await db.user.findFirst({ where: { phone } })
  if (!user) return jsonError('کاربری با این شماره موبایل یافت نشد', 404)
  if (!user.isActive) return jsonError('حساب کاربری غیرفعال است', 403)

  const hashedPassword = await bcrypt.hash(password, 12)
  await db.user.update({ where: { id: user.id }, data: { password: hashedPassword } })

  return NextResponse.json({ success: true })
}
