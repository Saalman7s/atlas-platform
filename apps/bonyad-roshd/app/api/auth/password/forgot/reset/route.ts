import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { normalizeMobile, readPasswordResetToken } from '@/lib/registration'

const schema = z.object({
  mobile: z.string(),
  resetToken: z.string().min(1),
  password: z.string().min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد.').max(128),
  passwordConfirmation: z.string(),
}).refine((value) => value.password === value.passwordConfirmation, {
  path: ['passwordConfirmation'],
  message: 'تکرار رمز عبور یکسان نیست.',
})

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات معتبر نیست.' }, { status: 422 })

  const mobile = normalizeMobile(parsed.data.mobile)
  const token = readPasswordResetToken(parsed.data.resetToken)
  if (!mobile || !token || token.mobile !== mobile) {
    return NextResponse.json({ error: 'تأیید هویت منقضی شده؛ دوباره کد بگیرید.' }, { status: 401 })
  }

  const user = await db.user.findUnique({ where: { phone: mobile }, select: { id: true, isActive: true } })
  if (!user) return NextResponse.json({ error: 'حسابی با این شماره پیدا نشد.' }, { status: 404 })
  if (!user.isActive) return NextResponse.json({ error: 'حساب کاربری غیرفعال است.' }, { status: 403 })

  const password = await bcrypt.hash(parsed.data.password, 12)
  try {
    await db.$transaction(async (transaction) => {
      const otp = await transaction.oTP.findUnique({ where: { id: token.otpId } })
      if (!otp || otp.mobile !== mobile || otp.isUsed || otp.expiresAt <= new Date() || otp.attempts >= 3) {
        throw new Error('RESET_OTP_INVALID')
      }
      await transaction.user.update({ where: { id: user.id }, data: { password } })
      await transaction.oTP.update({ where: { id: otp.id }, data: { isUsed: true } })
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'RESET_OTP_INVALID') {
      return NextResponse.json({ error: 'کد تأیید منقضی یا مصرف شده است؛ دوباره کد بگیرید.' }, { status: 400 })
    }
    return NextResponse.json({ error: 'تغییر رمز انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
