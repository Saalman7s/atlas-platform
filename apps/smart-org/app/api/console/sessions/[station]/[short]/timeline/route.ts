// GET /api/console/sessions/:station/:short/timeline?offset=N — card ۲۸.
// Opens a real `text/event-stream` to the browser; internally polls
// session-console's offset-based tail (card ۲۷) and relays new lines —
// see `lib/console/sse.ts`'s doc comment for why polling, not a true
// upstream push. Read-only: no POST in this directory, anywhere.
//
// 🔴 کارت ۶۲ — محدودیتِ شناخته‌شده: `lib/console/sse.ts` (مسیر کارت ۶۱،
// اینجا دست‌نخورده طبق قاعده‌ی این کارت) هنوز overload ی نمونه ندارد —
// `createTimelineSseStream` همیشه نمونه‌ی پیش‌فرض/پس‌روی‌سازگار را می‌زند.
// گیت این‌جا هم‌الگوی بقیه‌ی ۱۱ route تصمیم می‌گیرد، ولی چون داده‌ی واقعی
// نمی‌تواند از نمونه‌ی دیگری بیاید، هر `instanceKey` غیر از پیش‌فرض ⇒
// `consoleNotFound()` (نه سرو کردن نمونه‌ی غلط). در گزارش کارت: کارت ۶۶/
// بعدی باید `sse.ts` را هم overload ی نمونه بدهد تا عضوهای معمولی هم
// تایم‌لاینِ زنده‌ی خودشان را ببینند.
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound, assertInstanceInScope, defaultInstanceKey } from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { isValidStation, isValidShortId } from '@/lib/console/client'
import { createTimelineSseStream } from '@/lib/console/sse'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ station: string; short: string }> },
) {
  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const { station, short } = await params
  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')

  // Malformed station/short never reaches `lib/console/client.ts`'s own
  // fetch, let alone session-console — the same two-independent-layers
  // posture that service's own README documents for itself.
  if (!isValidStation(station) || !isValidShortId(short)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'TIMELINE_TAIL',
      result: 'DENY',
      argv: { reason: 'invalid_params' },
    })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  const requestedInstance = req.nextUrl.searchParams.get('instance')?.trim()
  const defaultKey = defaultInstanceKey()
  const instanceKey = requestedInstance || (gate.scope.kind === 'own' ? gate.scope.instance : defaultKey)
  if (!assertInstanceInScope(gate, instanceKey)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'TIMELINE_TAIL',
      result: 'ERROR',
      argv: { reason: 'instance_out_of_scope', instance: instanceKey, scope: gate.scope.kind },
    })
    return consoleNotFound()
  }
  // `sse.ts` (کارت ۶۱'s path) هنوز فقط نمونه‌ی پیش‌فرض را می‌زند — هدف‌گیری
  // واقعی نمونه‌ی دیگر اینجا ممکن نیست، به‌جای سروکردنِ نمونه‌ی غلط، ۴۰۴.
  if (instanceKey !== defaultKey) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'TIMELINE_TAIL',
      result: 'ERROR',
      argv: { reason: 'instance_not_supported_yet', instance: instanceKey },
    })
    return consoleNotFound()
  }
  const instance = getConsoleInstance(instanceKey)
  if (!instance || !instance.token) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'TIMELINE_TAIL',
      result: 'ERROR',
      argv: { reason: 'not_configured', instance: instanceKey },
    })
    return NextResponse.json({ success: false, error: 'کنسول تنظیم نشده است' })
  }

  const offsetParam = req.nextUrl.searchParams.get('offset')
  const offset = offsetParam && Number.isFinite(Number(offsetParam)) ? Math.max(0, Number(offsetParam)) : 0

  await logConsoleAudit({
    actorUserId: gate.user.id,
    actorIp: ip,
    userAgent: ua,
    station,
    sessionShortId: short,
    verb: 'TIMELINE_TAIL',
    result: 'OK',
    argv: { offset, instance: instanceKey, scope: gate.scope.kind },
  })

  const abort = new AbortController()
  req.signal.addEventListener('abort', () => abort.abort(), { once: true })

  const stream = createTimelineSseStream(station, short, offset, abort.signal)
  return new Response(stream, {
    status: 200,
    headers: {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive',
      // Same reasoning as `app/api/chat/[id]/messages/route.ts`: a
      // buffering proxy would turn this live tail back into "arrives all
      // at once", which is the one thing this route exists to avoid.
      'x-accel-buffering': 'no',
    },
  })
}
