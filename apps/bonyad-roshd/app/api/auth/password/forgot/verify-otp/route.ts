import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { issuePasswordResetToken, normalizeDigits, normalizeMobile, verifyRegistrationOtp } from '@/lib/registration'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  const code = normalizeDigits(body?.code)
  if (!mobile || !code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'شمارهٔ موبایل یا کد شش‌رقمی معتبر نیست.' }, { status: 422 })
  }

  const user = await db.user.findUnique({ where: { phone: mobile }, select: { id: true, isActive: true } })
  if (!user) return NextResponse.json({ error: 'حسابی با این شماره پیدا نشد.' }, { status: 404 })
  if (!user.isActive) return NextResponse.json({ error: 'حساب کاربری غیرفعال است.' }, { status: 403 })

  const result = await verifyRegistrationOtp(mobile, code)
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 })
  return NextResponse.json({ success: true, resetToken: issuePasswordResetToken(mobile, result.otpId) })
}
