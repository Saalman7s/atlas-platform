// GET /api/console/sessions/:station/:short/timeline?offset=N — card ۲۸.
// Opens a real `text/event-stream` to the browser; internally polls
// session-console's offset-based tail (card ۲۷) and relays new lines —
// see `lib/console/sse.ts`'s doc comment for why polling, not a true
// upstream push. Read-only: no POST in this directory, anywhere.
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound } from '@/lib/console/auth'
import { logConsoleAudit } from '@/lib/console/audit'
import { isConsoleConfigured, isValidStation, isValidShortId } from '@/lib/console/client'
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

  if (!isConsoleConfigured()) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'TIMELINE_TAIL',
      result: 'ERROR',
      argv: { reason: 'not_configured' },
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
    argv: { offset },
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
