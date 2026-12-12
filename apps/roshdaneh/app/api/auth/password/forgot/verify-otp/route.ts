import { NextResponse } from 'next/server'
import { normalizeMobile, verifyPasswordResetOtp } from '@/lib/registration'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  const code = typeof body?.code === 'string' ? body.code.replace(/\D/g, '') : ''
  if (!mobile) return NextResponse.json({ error: 'شمارهٔ همراه معتبر وارد کنید.' }, { status: 422 })
  if (code.length !== 6) return NextResponse.json({ error: 'کد ۶ رقمی را وارد کنید.' }, { status: 422 })
  const result = await verifyPasswordResetOtp(mobile, code)
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 })
  return NextResponse.json({ resetToken: result.resetToken })
}
