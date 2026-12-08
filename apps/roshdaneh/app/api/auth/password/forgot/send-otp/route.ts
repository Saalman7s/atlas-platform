import { NextResponse } from 'next/server'
import { normalizeMobile, sendPasswordResetOtp } from '@/lib/registration'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  if (!mobile) return NextResponse.json({ error: 'شمارهٔ همراه معتبر وارد کنید.' }, { status: 422 })
  const result = await sendPasswordResetOtp(mobile)
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: result.status })
  return NextResponse.json({ success: true, expiresInSeconds: 300 })
}
