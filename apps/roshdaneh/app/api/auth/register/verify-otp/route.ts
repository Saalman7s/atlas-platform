import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import {
  issueRegistrationVerificationToken,
  normalizeDigits,
  normalizeMobile,
  readRegistrationVerificationToken,
  REGISTRATION_VERIFICATION_COOKIE,
  REGISTRATION_VERIFICATION_TTL_SECONDS,
  verifyRegistrationOtp,
} from '@/bonyad/lib/registration'

export async function GET() {
  const cookieStore = await cookies()
  const verified = readRegistrationVerificationToken(cookieStore.get(REGISTRATION_VERIFICATION_COOKIE)?.value)
  if (!verified) return NextResponse.json({ error: 'شماره همراه را دوباره تأیید کنید.' }, { status: 401 })

  const [otp, user] = await Promise.all([
    db.oTP.findUnique({ where: { id: verified.otpId }, select: { mobile: true, isUsed: true, expiresAt: true } }),
    db.user.findUnique({ where: { phone: verified.mobile }, select: { id: true } }),
  ])
  if (!otp || otp.mobile !== verified.mobile || otp.isUsed || otp.expiresAt <= new Date() || user) {
    return NextResponse.json({ error: 'تأیید شماره منقضی شده است.' }, { status: 401 })
  }
  return NextResponse.json({ mobile: verified.mobile })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  const code = normalizeDigits(body?.code)
  if (!mobile || !code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'شماره همراه یا کد شش‌رقمی معتبر نیست.' }, { status: 422 })
  }
  const result = await verifyRegistrationOtp(mobile, code)
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 })

  const existingUser = await db.user.findUnique({ where: { phone: mobile }, select: { id: true } })
  if (existingUser) return NextResponse.json({ success: true, existing: true, mobile })

  const response = NextResponse.json({ success: true, existing: false, mobile })
  response.cookies.set({
    name: REGISTRATION_VERIFICATION_COOKIE,
    value: issueRegistrationVerificationToken(mobile, result.otpId),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth/register',
    maxAge: REGISTRATION_VERIFICATION_TTL_SECONDS,
  })
  return response
}
