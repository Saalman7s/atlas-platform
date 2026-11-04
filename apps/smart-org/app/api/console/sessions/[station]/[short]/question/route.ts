// GET /api/console/sessions/:station/:short/question — card SMO-M29/6B.
// Read-only passthrough to session-console. Mirrors the security posture of
// the transcript route (GET-only, no CSRF/nonce/unlock required — reads never
// mutate state). Returns 200 + `{questions, snapshot}` or 204 when no question
// is pending (session-console answered 204 upstream).
//
// 204 is forwarded as an empty-body 204 so the caller can distinguish
// "question present" from "no question" without parsing a body.
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound, assertInstanceInScope, defaultInstanceKey } from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { getQuestion, isValidStation, isValidShortId, ConsoleUpstreamError } from '@/lib/console/client'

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
      verb: 'QUESTION_GET',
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

  try {
    const result = await getQuestion(instance, station, short)
    if (result === null) {
      await audit('OK', { noQuestion: true, instance: instanceKey })
      return new NextResponse(null, { status: 204 })
    }
    await audit('OK', { count: result.questions.length, instance: instanceKey })
    return NextResponse.json({ questions: result.questions, snapshot: result.snapshot })
  } catch (error) {
    await audit('ERROR', { message: error instanceof Error ? error.message : String(error) })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' }, { status: 502 })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 500 })
  }
}
