import { NextResponse } from 'next/server'
import { db as socialDb } from '@/lib/db'
import { db as foundationDb } from '@/bonyad/lib/db'
import { ensureMirroredAccount } from '@/bonyad/lib/account-bridge'
import { normalizeDigits, normalizeMobile, verifyRegistrationOtp } from '@/bonyad/lib/registration'
import { issueMobileTokens, loadMobileTenants, loadMobileUser } from '@/lib/mobile-auth'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const mobile = normalizeMobile(body?.mobile)
  const code = normalizeDigits(body?.code)
  if (!mobile || !code || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ error: 'شمارهٔ موبایل یا کد شش‌رقمی معتبر نیست.' }, { status: 422 })
  }

  const result = await verifyRegistrationOtp(mobile, code)
  if (!result.ok) return NextResponse.json({ error: result.message }, { status: 400 })

  const [foundationUser, socialUser] = await Promise.all([
    foundationDb.user.findUnique({ where: { phone: mobile }, select: { id: true } }),
    socialDb.user.findUnique({ where: { phone: mobile }, select: { id: true } }),
  ])
  if (!foundationUser && !socialUser) {
    return NextResponse.json({ error: 'حسابی با این شماره پیدا نشد.' }, { status: 404 })
  }

  let userId: string
  try {
    const mirrored = await ensureMirroredAccount(mobile)
    if (!mirrored) return NextResponse.json({ error: 'حسابی با این شماره پیدا نشد.' }, { status: 404 })
    userId = mirrored.id
  } catch (error) {
    console.error('[roshdaneh][mobile-auth] account mirror unavailable', error instanceof Error ? error.message : 'unknown')
    return NextResponse.json({ error: 'ورود این حساب کامل نشد؛ دوباره تلاش کنید.' }, { status: 503 })
  }

  const user = await loadMobileUser(userId)
  if (!user) return NextResponse.json({ error: 'حساب کاربری غیرفعال است.' }, { status: 403 })

  const consumed = await foundationDb.oTP.updateMany({
    where: { id: result.otpId, isUsed: false, code, attempts: { lt: 3 }, expiresAt: { gt: new Date() } },
    data: { isUsed: true },
  })
  if (consumed.count !== 1) {
    return NextResponse.json({ error: 'کد تأیید قبلاً مصرف شده یا مهلتش پایان یافته است.' }, { status: 400 })
  }

  const tokens = issueMobileTokens(user)
  const tenants = await loadMobileTenants(user.id, user.organizationId)
  return NextResponse.json({ ...tokens, tenants })
}
