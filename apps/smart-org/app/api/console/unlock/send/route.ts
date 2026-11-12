// POST /api/console/unlock/send — درخواست کد پیامکی تازه به موبایل خودِ کاربر.
// کارت ۲۹ فقط «POST /api/console/unlock: کد پیامکی ⇒ توکن unlock» را گفته
// بود؛ ارسال خودِ کد باید از جایی شروع شود — این زیرمسیر همان نقطه‌ی شروع
// است (هنوز زیر api/console/unlock/** است، در مالکیت همین کارت).
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { sendConsoleOTP } from '@/lib/console/auth/otp'
import { logConsoleAudit } from '@/lib/console/audit'
import { issueLoginLinks } from '@/lib/messenger/link'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  // کارت ۶۲: هنوز پیش از پین‌شدن دستگاه ممکن است صدا شود — بی چکِ دستگاه،
  // دقیقاً مثل `nonce`/`unlock`.
  const gate = await getConsoleGate(req, { requireDevice: false })
  if (!gate.ok) return consoleNotFound()
  const user = gate.user

  const nonce = req.headers.get(CONSOLE_NONCE_HEADER)
  if (!consumeConsoleNonce(nonce, user.id)) {
    return NextResponse.json({ success: false, error: 'nonce نامعتبر' }, { status: 403 })
  }

  // بدون هدف‌گیری نمونه‌ی خاصی (ارسال کد فقط به موبایلِ خودِ کاربر) —
  // فراخوانیِ دفاعی/یکدستی با بقیه‌ی ۱۱ route.
  const scopeInstance = gate.scope.kind === 'own' ? gate.scope.instance : defaultInstanceKey()
  if (!assertInstanceInScope(gate, scopeInstance)) return consoleNotFound()

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')
  const result = await sendConsoleOTP(user.id, user.mobile)

  await logConsoleAudit({
    actorUserId: user.id,
    actorIp: ip,
    userAgent: ua,
    verb: 'UNLOCK_SEND',
    result: result.ok ? 'OK' : 'ERROR',
    argv: { instance: scopeInstance, scope: gate.scope.kind },
  })

  if (!result.ok) {
    return NextResponse.json({ success: false, error: result.error, ok: false, via: null }, { status: 400 })
  }

  // پیوندهای اختیاری «اتصال به ربات» — همان شرط login/start (کارت ۸الف، عمومی‌شده در کارت ۱۲).
  const links = await issueLoginLinks(user.id, result.channel)
  return NextResponse.json({ success: true, ok: true, via: result.via, links: links.length ? links : undefined })
}
