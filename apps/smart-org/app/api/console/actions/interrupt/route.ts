// POST /api/console/actions/interrupt — SMO-M35/B: "توقف کار و ارسال پیام".
// Same gate/CSRF/step-up shape as `stop`; class `write` (not `destructive`
// — interrupt is reversible, the manager resumes when the new message arrives).
// Upstream: POST /sessions/:station/:short/interrupt
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  issueUnlockToken,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { isValidStation, isValidShortId, consoleWriteFetch, clientIp, ConsoleUpstreamError } from '../_lib'

export const dynamic = 'force-dynamic'

interface InterruptBody {
  station?: string
  short?: string
  /** کارت ۶۲: نمونه‌ی هدف — پیش‌فرض نمونه‌ی پیش‌فرض/پس‌روی‌سازگار است. */
  instance?: string
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const nonce = req.headers.get(CONSOLE_NONCE_HEADER)
  if (!consumeConsoleNonce(nonce, gate.user.id)) {
    return NextResponse.json({ success: false, error: 'nonce نامعتبر' }, { status: 403 })
  }

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')

  const body = (await req.json().catch(() => null)) as InterruptBody | null
  const station = body?.station?.trim()
  const short = body?.short?.trim()

  if (!station || !short || !isValidStation(station) || !isValidShortId(short)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'INTERRUPT',
      result: 'ERROR',
      argv: { reason: 'invalid_input' },
    })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  // Interrupt is a `write`-class verb (not `destructive`) — it signals the
  // manager's work loop to stop the current tool call and pick up the next
  // message. The session keeps running; no context is lost.
  const unlockToken = issueUnlockToken(gate.user.id, 'write')

  const instanceKey = body?.instance?.trim() || defaultInstanceKey()
  if (!assertInstanceInScope(gate, instanceKey)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'INTERRUPT',
      result: 'ERROR',
      argv: { reason: 'instance_out_of_scope', instance: instanceKey, scope: gate.scope.kind },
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
      verb: 'INTERRUPT',
      result: 'ERROR',
      argv: { reason: 'not_configured', instance: instanceKey },
    })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  try {
    const { status, json } = await consoleWriteFetch(instance, `/sessions/${station}/${short}/interrupt`, unlockToken as string, {})

    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'INTERRUPT',
      result: status === 200 ? 'OK' : 'ERROR',
      argv: { upstreamStatus: status, ok: json?.ok ?? null, evidence: json?.evidence ?? null, instance: instanceKey, scope: gate.scope.kind },
    })

    if (status !== 200) {
      return NextResponse.json(
        { success: false, error: (json?.error as string) ?? 'خطای کنسول' },
        { status: status >= 400 && status < 600 ? status : 502 }
      )
    }
    return NextResponse.json({ success: true, ok: json?.ok ?? true, evidence: json?.evidence ?? null })
  } catch (error) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'INTERRUPT',
      result: 'ERROR',
      argv: { message: error instanceof Error ? error.message : String(error) },
    })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' }, { status: 200 })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 200 })
  }
}
