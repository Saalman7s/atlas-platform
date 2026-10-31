// GET /api/console/nonce — نانس یک‌بارمصرف CSRF برای فعل‌های POST کنسول
// (DESIGN.md §۳ T3، کارت ۲۹). خودِ این مسیر device-gated نیست — باید قبل از
// پین‌شدن اولین دستگاه هم کار کند (بدون نانس، unlock حتی برای اولین بار
// ممکن نیست) — کارت ۶۲: `getConsoleGate(req, { requireDevice: false })`،
// نه یک چکِ نقشِ جداگانه، تا دامنه (`scope`) همان‌جا که برای همه‌ی ۱۲
// route تصمیم می‌گیرد تصمیم بگیرد.
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound, isAllowedOrigin, issueConsoleNonce, assertInstanceInScope, defaultInstanceKey } from '@/lib/console/auth'
import { logConsoleAudit } from '@/lib/console/audit'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function GET(req: NextRequest) {
  // سخت‌تر از چیزی که کارت برای GET خواسته بود (کارت فقط POST را به Origin
  // مقید کرده بود) — نانس بی‌فایده است مگر همان Origin بعداً در unlock هم
  // تأیید شود، ولی صدور رایگانش به مبدأ بیگانه هم دلیلی ندارد.
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  const gate = await getConsoleGate(req, { requireDevice: false })
  if (!gate.ok) return consoleNotFound()

  // این route هیچ نمونه‌ی مشخصی را هدف نمی‌گیرد (نانس فقط برای خودِ کاربر
  // است) — فراخوانیِ دفاعی/برای یکدستیِ الگو با بقیه‌ی ۱۱ route؛ با
  // `kind:'all'` یا نمونه‌ی خودِ کاربر همیشه قبول است.
  const instance = gate.scope.kind === 'own' ? gate.scope.instance : defaultInstanceKey()
  if (!assertInstanceInScope(gate, instance)) return consoleNotFound()

  const nonce = issueConsoleNonce(gate.user.id)

  await logConsoleAudit({
    actorUserId: gate.user.id,
    actorIp: clientIp(req),
    userAgent: req.headers.get('user-agent'),
    verb: 'NONCE',
    result: 'OK',
    argv: { instance, scope: gate.scope.kind },
  })

  return NextResponse.json({ success: true, nonce })
}
