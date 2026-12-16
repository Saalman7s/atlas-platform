import { readFormDataWithLimit } from '@/bonyad/lib/form-data'
import { fileError, store, StorageUnavailable } from '@/lib/storage'
import { fileImage, InvalidImage, maxForm } from '@/lib/storage/images'
import { avatarBinding } from '@/lib/storage/domain'
import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/bonyad/lib/db'
import { ensureMirroredAccount } from '@/bonyad/lib/account-bridge'
import {
  readRegistrationVerificationToken,
  REGISTRATION_VERIFICATION_COOKIE,
} from '@/bonyad/lib/registration'

const schema = z.object({
  firstName: z.string().trim().min(2).max(60),
  lastName: z.string().trim().max(80),
  password: z.string().min(8).max(128),
  passwordConfirmation: z.string(),
}).refine((value) => value.password === value.passwordConfirmation, {
  path: ['passwordConfirmation'],
  message: 'تکرار رمز عبور یکسان نیست.',
})

export async function POST(request: Request) {
  const form = await readFormDataWithLimit(request, maxForm).catch(() => null)
  if (!form) return NextResponse.json({ error: 'فرم ثبت‌نام قابل خواندن نیست.' }, { status: 400 })

  const parsed = schema.safeParse({
    firstName: form.get('firstName'),
    lastName: form.get('lastName') || '',
    password: form.get('password'),
    passwordConfirmation: form.get('passwordConfirmation'),
  })
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات ثبت‌نام معتبر نیست.' }, { status: 422 })

  const cookieStore = await cookies()
  const verified = readRegistrationVerificationToken(cookieStore.get(REGISTRATION_VERIFICATION_COOKIE)?.value)
  if (!verified) return NextResponse.json({ error: 'ابتدا شماره همراه را با کد تأیید کنید.' }, { status: 401 })

  const avatarEntry = form.get('avatar')
  if (await db.user.findUnique({ where: { phone: verified.mobile }, select: { id: true } })) {
    return NextResponse.json({ error: 'این شماره قبلاً ثبت شده است.' }, { status: 409 })
  }

  const password = await bcrypt.hash(parsed.data.password, 12)
  try {
    const id = randomUUID()
    const avatar = avatarEntry instanceof File && (avatarEntry.size > 0 || avatarEntry.name)
      ? await store(avatarBinding(id), await fileImage(avatarEntry)) : null
    const user = await db.$transaction(async (transaction) => {
      const currentOtp = await transaction.oTP.findUnique({ where: { id: verified.otpId } })
      if (
        !currentOtp || currentOtp.mobile !== verified.mobile || currentOtp.isUsed ||
        currentOtp.expiresAt <= new Date() || currentOtp.attempts >= 3
      ) throw new Error('OTP_INVALID')

      const created = await transaction.user.create({
        data: {
          id,
          phone: verified.mobile,
          password,
          name: [parsed.data.firstName, parsed.data.lastName].filter(Boolean).join(' '),
          role: 'OPERATOR',
          isActive: true,
          avatarFileId: avatar?.id,
          avatarMimeType: avatar?.mime,
        },
        select: { id: true },
      })
      await transaction.oTP.update({ where: { id: currentOtp.id }, data: { isUsed: true } })
      return created
    })

    try {
      await ensureMirroredAccount(verified.mobile)
    } catch (error) {
      console.error('[roshdaneh][register] account mirror unavailable', error instanceof Error ? error.message : 'unknown')
      return NextResponse.json({ error: 'حساب ساخته شد، اما اتصال ورود کامل نشد. با کد یکبارمصرف دوباره وارد شوید.' }, { status: 503 })
    }

    const response = NextResponse.json({ success: true, userId: user.id, mobile: verified.mobile }, { status: 201 })
    response.cookies.set({ name: REGISTRATION_VERIFICATION_COOKIE, value: '', path: '/api/auth/register', maxAge: 0, secure: (process.env.NEXTAUTH_URL ?? '').startsWith('https://'), sameSite: 'lax' })
    return response
  } catch (error) {
    if (error instanceof InvalidImage || error instanceof StorageUnavailable) return fileError(error)
    if (error instanceof Error && error.message === 'OTP_INVALID') {
      return NextResponse.json({ error: 'تأیید شماره منقضی یا مصرف شده است؛ کد تازه بگیرید.' }, { status: 400 })
    }
    const details = error && typeof error === 'object' ? error as { name?: unknown; code?: unknown; meta?: { target?: unknown } } : null
    const errorName = typeof details?.name === 'string' ? details.name : 'UnknownError'
    const errorCode = typeof details?.code === 'string' ? details.code : undefined
    const target = Array.isArray(details?.meta?.target)
      ? details.meta.target.filter((value): value is string => typeof value === 'string')
      : undefined
    console.error('[bonyad-roshd][register] account creation failed', { errorName, errorCode, target })

    if (errorCode === 'P2002') {
      return NextResponse.json({ error: 'برای این شماره قبلاً حساب ساخته شده است؛ از صفحهٔ ورود استفاده کنید.' }, { status: 409 })
    }
    if (errorCode === 'P2021' || errorCode === 'P2022') {
      return NextResponse.json({ error: 'پایگاه دادهٔ ثبت‌نام به‌روز نیست؛ migration اپ را اجرا کنید.' }, { status: 503 })
    }

    const message = process.env.NODE_ENV === 'production'
      ? 'ساخت حساب انجام نشد؛ دوباره تلاش کنید.'
      : `خطای ساخت حساب (${errorCode || errorName}).`
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
