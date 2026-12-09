import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { db as socialDb } from '@/lib/db'
import { ensureMirroredAccount } from '@/bonyad/lib/account-bridge'
import { checkRateLimit, getClientIp, rateLimitMessage } from '@/bonyad/lib/rate-limit'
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

const VERIFY_WINDOW_MS = 10 * 60 * 1000
const VERIFY_MAX_PER_PHONE = 10
const VERIFY_MAX_PER_IP = 30

export async function POST(request: Request) {
  const ip = getClientIp(request)
  const ipLimit = checkRateLimit(`rl:verify:ip:${ip}`, VERIFY_MAX_PER_IP, VERIFY_WINDOW_MS)
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: rateLimitMessage(ipLimit.retryAfterSeconds) }, { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } })
  }

  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  const code = normalizeDigits(body?.code)
  if (!mobile || !code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'شماره همراه یا کد شش‌رقمی معتبر نیست.' }, { status: 422 })
  }

  const phoneLimit = checkRateLimit(`rl:verify:phone:${mobile}`, VERIFY_MAX_PER_PHONE, VERIFY_WINDOW_MS)
  if (!phoneLimit.allowed) {
    return NextResponse.json({ error: rateLimitMessage(phoneLimit.retryAfterSeconds) }, { status: 429, headers: { 'Retry-After': String(phoneLimit.retryAfterSeconds) } })
  }
  const result = await verifyRegistrationOtp(mobile, code)
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 })

  const [foundationUser, socialUser] = await Promise.all([
    db.user.findUnique({ where: { phone: mobile }, select: { id: true } }),
    socialDb.user.findUnique({ where: { phone: mobile }, select: { id: true } }),
  ])
  if (foundationUser || socialUser) {
    try {
      await ensureMirroredAccount(mobile)
      const verifiedOtp = await db.oTP.findUnique({ where: { id: result.otpId }, select: { code: true, attempts: true, expiresAt: true, isUsed: true } })
      if (!verifiedOtp || verifiedOtp.isUsed || verifiedOtp.expiresAt <= new Date() || verifiedOtp.attempts >= 3) {
        return NextResponse.json({ error: 'مهلت کد پایان یافته؛ کد تازه بگیرید.' }, { status: 400 })
      }
      const legacyOtp = await socialDb.oTP.create({ data: { mobile, code: verifiedOtp.code, attempts: verifiedOtp.attempts, expiresAt: verifiedOtp.expiresAt } })
      const consumed = await db.oTP.updateMany({ where: { id: result.otpId, isUsed: false, attempts: { lt: 3 }, expiresAt: { gt: new Date() } }, data: { isUsed: true } })
      if (consumed.count !== 1) {
        await socialDb.oTP.update({ where: { id: legacyOtp.id }, data: { isUsed: true } })
        return NextResponse.json({ error: 'کد تأیید قبلاً مصرف شده یا مهلتش پایان یافته است.' }, { status: 400 })
      }
      return NextResponse.json({ success: true, existing: true, mobile })
    } catch (error) {
      console.error('[roshdaneh][otp] account mirror unavailable', error instanceof Error ? error.message : 'unknown')
      return NextResponse.json({ error: 'ورود این حساب کامل نشد؛ دوباره تلاش کنید یا با پشتیبانی تماس بگیرید.' }, { status: 503 })
    }
  }

  const response = NextResponse.json({ success: true, existing: false, mobile })
  response.cookies.set({
    name: REGISTRATION_VERIFICATION_COOKIE,
    value: issueRegistrationVerificationToken(mobile, result.otpId),
    httpOnly: true,
    secure: (process.env.NEXTAUTH_URL ?? '').startsWith('https://'),
    sameSite: 'lax',
    path: '/api/auth/register',
    maxAge: REGISTRATION_VERIFICATION_TTL_SECONDS,
  })
  return response
}
