// POST /api/console/unlock/send — درخواست کد پیامکی تازه به موبایل خودِ کاربر.
// کارت ۲۹ فقط «POST /api/console/unlock: کد پیامکی ⇒ توکن unlock» را گفته
// بود؛ ارسال خودِ کد باید از جایی شروع شود — این زیرمسیر همان نقطه‌ی شروع
// است (هنوز زیر api/console/unlock/** است، در مالکیت همین کارت).
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { isAllowedOrigin, consumeConsoleNonce, CONSOLE_NONCE_HEADER } from '@/lib/console/auth'
import { sendConsoleOTP } from '@/lib/console/auth/otp'
import { logConsoleAudit } from '@/lib/console/audit'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  const user = await currentUser()
  if (!user?.id || !(user.role === 'OWNER' || user.isPlatformAdmin)) {
    return NextResponse.json({ success: false, error: 'یافت نشد' }, { status: 404 })
  }

  const nonce = req.headers.get(CONSOLE_NONCE_HEADER)
  if (!consumeConsoleNonce(nonce, user.id)) {
    return NextResponse.json({ success: false, error: 'nonce نامعتبر' }, { status: 403 })
  }

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')
  const result = await sendConsoleOTP(user.mobile)

  await logConsoleAudit({
    actorUserId: user.id,
    actorIp: ip,
    userAgent: ua,
    verb: 'UNLOCK_SEND',
    result: result.ok ? 'OK' : 'ERROR',
  })

  if (!result.ok) return NextResponse.json({ success: false, error: result.error }, { status: 400 })
  return NextResponse.json({ success: true })
}
