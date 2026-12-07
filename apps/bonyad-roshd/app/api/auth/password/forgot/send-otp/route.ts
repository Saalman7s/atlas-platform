import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeMobile, sendRegistrationOtp } from '@/lib/registration'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  if (!mobile) return NextResponse.json({ error: 'شمارهٔ موبایل معتبر وارد کنید.' }, { status: 422 })

  const user = await db.user.findUnique({ where: { phone: mobile }, select: { id: true, isActive: true } })
  if (!user) return NextResponse.json({ error: 'حسابی با این شماره پیدا نشد.' }, { status: 404 })
  if (!user.isActive) return NextResponse.json({ error: 'حساب کاربری غیرفعال است.' }, { status: 403 })

  const result = await sendRegistrationOtp(mobile)
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: result.status })
  return NextResponse.json({ success: true, expiresInSeconds: 300 })
}
