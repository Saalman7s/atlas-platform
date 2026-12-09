import { NextResponse } from 'next/server'
import { normalizeMobile, sendRegistrationOtp } from '@/bonyad/lib/registration'
import { checkRateLimit, getClientIp, rateLimitMessage } from '@/bonyad/lib/rate-limit'

const OTP_WINDOW_MS = 10 * 60 * 1000
const OTP_MAX_PER_PHONE = 5
const OTP_MAX_PER_IP = 20

export async function POST(request: Request) {
  const ip = getClientIp(request)
  const ipLimit = checkRateLimit(`rl:otp:ip:${ip}`, OTP_MAX_PER_IP, OTP_WINDOW_MS)
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: rateLimitMessage(ipLimit.retryAfterSeconds) }, { status: 429, headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) } })
  }

  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  if (!mobile) return NextResponse.json({ error: 'شمارهٔ همراه معتبر وارد کنید.' }, { status: 422 })

  const phoneLimit = checkRateLimit(`rl:otp:phone:${mobile}`, OTP_MAX_PER_PHONE, OTP_WINDOW_MS)
  if (!phoneLimit.allowed) {
    return NextResponse.json({ error: rateLimitMessage(phoneLimit.retryAfterSeconds) }, { status: 429, headers: { 'Retry-After': String(phoneLimit.retryAfterSeconds) } })
  }

  const result = await sendRegistrationOtp(mobile)
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: result.status })
  return NextResponse.json({ success: true, expiresInSeconds: 300 })
}
