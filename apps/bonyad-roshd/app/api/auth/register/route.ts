import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { normalizeDigits, normalizeMobile, verifyRegistrationOtp } from '@/lib/registration'

const schema = z.object({
  mobile: z.string(),
  code: z.string().regex(/^\d{6}$/),
  name: z.string().trim().min(2).max(100),
  password: z.string().min(10).max(128),
  passwordConfirmation: z.string(),
}).refine((value) => value.password === value.passwordConfirmation, { path: ['passwordConfirmation'], message: 'تکرار رمز عبور یکسان نیست.' })

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = schema.safeParse(body && typeof body === 'object' ? { ...body, code: normalizeDigits(body.code) } : body)
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات ثبت‌نام معتبر نیست.' }, { status: 422 })
  const mobile = normalizeMobile(parsed.data.mobile)
  if (!mobile) return NextResponse.json({ error: 'شمارهٔ همراه معتبر نیست.' }, { status: 422 })
  if (await db.user.findUnique({ where: { phone: mobile }, select: { id: true } })) {
    return NextResponse.json({ error: 'این شماره قبلاً ثبت شده است.' }, { status: 409 })
  }

  const verification = await verifyRegistrationOtp(mobile, parsed.data.code)
  if (!verification.ok) return NextResponse.json({ error: verification.message }, { status: 400 })
  const password = await bcrypt.hash(parsed.data.password, 12)
  try {
    const user = await db.$transaction(async (transaction) => {
      const currentOtp = await transaction.oTP.findUnique({ where: { id: verification.otpId } })
      if (!currentOtp || currentOtp.isUsed || currentOtp.expiresAt < new Date() || currentOtp.code !== parsed.data.code) {
        throw new Error('OTP_INVALID')
      }
      const created = await transaction.user.create({
        data: { id: randomUUID(), phone: mobile, password, name: parsed.data.name, role: 'OPERATOR', isActive: true },
        select: { id: true },
      })
      await transaction.oTP.update({ where: { id: currentOtp.id }, data: { isUsed: true } })
      return created
    })
    return NextResponse.json({ success: true, userId: user.id }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message === 'OTP_INVALID') return NextResponse.json({ error: 'کد تایید قبلاً مصرف شده یا منقضی است.' }, { status: 400 })
    return NextResponse.json({ error: 'ساخت حساب انجام نشد؛ دوباره تلاش کنید.' }, { status: 409 })
  }
}
