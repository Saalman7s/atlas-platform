import bcrypt from 'bcryptjs'
import { randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/bonyad/lib/db'
import { ensureMirroredAccount } from '@/bonyad/lib/account-bridge'
import { checkRateLimit, getClientIp, rateLimitMessage } from '@/bonyad/lib/rate-limit'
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

function avatarMatchesMime(buffer: Buffer, mime: string): boolean {
  if (mime === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  if (mime === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  if (mime === 'image/webp') return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
  return false
}

const REGISTER_WINDOW_MS = 10 * 60 * 1000
const REGISTER_MAX_PER_IP = 10

export async function POST(request: Request) {
  const ip = getClientIp(request)
  const ipLimit = checkRateLimit(`rl:register:ip:${ip}`, REGISTER_MAX_PER_IP, REGISTER_WINDOW_MS)
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: rateLimitMessage(ipLimit.retryAfterSeconds) }, { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } })
  }

  const form = await request.formData().catch(() => null)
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
  let avatarData: Buffer | null = null
  let avatarMimeType: string | null = null
  if (avatarEntry instanceof File && (avatarEntry.size > 0 || avatarEntry.name)) {
    if (avatarEntry.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(avatarEntry.type)) {
      return NextResponse.json({ error: 'تصویر پروفایل باید JPEG، PNG یا WebP و حداکثر ۵ مگابایت باشد.' }, { status: 422 })
    }
    avatarData = Buffer.from(await avatarEntry.arrayBuffer())
    avatarMimeType = avatarEntry.type
    if (!avatarMatchesMime(avatarData, avatarMimeType)) {
      return NextResponse.json({ error: 'محتوای فایل با قالب تصویر اعلام‌شده هم‌خوانی ندارد.' }, { status: 422 })
    }
  }

  if (await db.user.findUnique({ where: { phone: verified.mobile }, select: { id: true } })) {
    return NextResponse.json({ error: 'این شماره قبلاً ثبت شده است.' }, { status: 409 })
  }

  const password = await bcrypt.hash(parsed.data.password, 12)
  try {
    const user = await db.$transaction(async (transaction) => {
      const currentOtp = await transaction.oTP.findUnique({ where: { id: verified.otpId } })
      if (
        !currentOtp || currentOtp.mobile !== verified.mobile || currentOtp.isUsed ||
        currentOtp.expiresAt <= new Date() || currentOtp.attempts >= 3
      ) throw new Error('OTP_INVALID')

      const created = await transaction.user.create({
        data: {
          id: randomUUID(),
          phone: verified.mobile,
          password,
          name: [parsed.data.firstName, parsed.data.lastName].filter(Boolean).join(' '),
          role: 'OPERATOR',
          isActive: true,
          avatarData: avatarData ? Uint8Array.from(avatarData) : null,
          avatarMimeType,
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
