import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeMobile, sendRegistrationOtp } from '@/lib/registration'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  if (!mobile) return NextResponse.json({ error: 'شمارهٔ همراه معتبر وارد کنید.' }, { status: 422 })
  if (await db.user.findUnique({ where: { phone: mobile }, select: { id: true } })) {
    return NextResponse.json({ error: 'این شماره قبلاً حساب دارد؛ از صفحهٔ ورود استفاده کنید.' }, { status: 409 })
  }
  const result = await sendRegistrationOtp(mobile)
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: result.status })
  return NextResponse.json({ success: true, expiresInSeconds: 300 })
}
