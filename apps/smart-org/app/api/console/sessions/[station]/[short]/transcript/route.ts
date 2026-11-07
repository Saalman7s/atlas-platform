// GET /api/console/sessions/:station/:short/transcript?tail=N — card ۲۸.
// "N پیام آخر گفتگو" button in the UI. Read-only passthrough to
// session-console (card ۲۷); no POST anywhere in this directory.
//
// کارت ۶۲: نمونه‌ی هدف از `?instance=` (ورودی) + دامنه — `getTranscript`
// از کارت ۶۱ overload ی نمونه دارد، پس این route واقعاً به نمونه‌ی درست
// می‌رسد (نه فقط ادعا — برخلاف `timeline` ی کناری که `sse.ts` هنوز
// تک‌نمونه‌ای است، گزارش کارت).
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound, assertInstanceInScope, defaultInstanceKey } from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { getTranscript, isValidStation, isValidShortId, ConsoleUpstreamError } from '@/lib/console/client'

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

  const audit = (result: 'OK' | 'DENY' | 'ERROR', extra?: Record<string, unknown>) =>
    logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'TRANSCRIPT_TAIL',
      result,
      argv: { scope: gate.scope.kind, ...extra },
    })

  if (!isValidStation(station) || !isValidShortId(short)) {
    await audit('DENY', { reason: 'invalid_params' })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  const requestedInstance = req.nextUrl.searchParams.get('instance')?.trim()
  const instanceKey =
    requestedInstance || (gate.scope.kind === 'own' ? gate.scope.instance : defaultInstanceKey())
  if (!assertInstanceInScope(gate, instanceKey)) {
    await audit('ERROR', { reason: 'instance_out_of_scope', instance: instanceKey })
    return consoleNotFound()
  }
  const instance = getConsoleInstance(instanceKey)
  if (!instance || !instance.token) {
    await audit('ERROR', { reason: 'not_configured', instance: instanceKey })
    return NextResponse.json({ success: false, error: 'کنسول تنظیم نشده است' })
  }

  const tailParam = req.nextUrl.searchParams.get('tail')
  const tail = tailParam && Number.isFinite(Number(tailParam)) ? Number(tailParam) : 20

  try {
    const { messages, events } = await getTranscript(instance, station, short, tail)
    await audit('OK', { tail, count: messages.length, events: events.length, instance: instanceKey })
    return NextResponse.json({ success: true, messages, events })
  } catch (error) {
    await audit('ERROR', { message: error instanceof Error ? error.message : String(error) })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' })
  }
}
