// POST /api/console/sessions/:station/:short/answer — card SMO-M29/6B.
// Submits an answer (or cancel) for a pending AskUserQuestion turn.
//
// Security posture: identical to the actions/message route —
//   • CSRF origin check
//   • console gate (must be authenticated with a valid device)
//   • CSRF nonce (one-time, consumed per-request)
//   • unlock-token of class `write` (cookie `console_unlock`)
//   • resign token for the target instance (each instance has its own secret)
//   • audit log on every request (OK / DENY / ERROR)
//
// Body shapes (from card spec):
//   { answers: number[][], snapshot: string }   — normal answer
//   { cancel: true, snapshot: string }           — user cancelled the dialog
//
// Response shapes:
//   { ok: true }                        — delivered
//   { ok: false, reason: string }       — service rejected
//   { questionChanged: true }           — 409 upstream; UI should re-poll
//   { success: false, error: string }   — gate/validation/upstream errors
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  verifyUnlockToken,
  UNLOCK_COOKIE,
  resignUnlockTokenFor,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { isValidStation, isValidShortId, postAnswer, ConsoleUpstreamError } from '@/lib/console/client'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

interface AnswerBody {
  answers?: number[][]
  cancel?: boolean
  snapshot?: string
  instance?: string
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ station: string; short: string }> },
) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const nonce = req.headers.get(CONSOLE_NONCE_HEADER)
  if (!consumeConsoleNonce(nonce, gate.user.id)) {
    return NextResponse.json({ success: false, error: 'nonce نامعتبر' }, { status: 403 })
  }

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
      verb: 'QUESTION_ANSWER',
      result,
      argv: { scope: gate.scope.kind, ...extra },
    })

  if (!isValidStation(station) || !isValidShortId(short)) {
    await audit('DENY', { reason: 'invalid_params' })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  // 🔴 Answer is a write verb — requires class `write` unlock token.
  const unlockToken = req.cookies.get(UNLOCK_COOKIE)?.value ?? null
  const unlock = verifyUnlockToken(unlockToken, gate.user.id, 'write')
  if (!unlock) {
    await audit('DENY', { reason: 'no_unlock' })
    return NextResponse.json(
      { success: false, error: 'قفل نوشتن باز نیست. مجوز را تمدید کنید.', requiresUnlock: true },
      { status: 401 },
    )
  }

  const body = (await req.json().catch(() => null)) as AnswerBody | null
  if (!body || typeof body.snapshot !== 'string') {
    await audit('DENY', { reason: 'missing_snapshot' })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر: snapshot لازم است' }, { status: 400 })
  }

  const isCancel = body.cancel === true
  if (!isCancel && !Array.isArray(body.answers)) {
    await audit('DENY', { reason: 'missing_answers' })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر: answers لازم است' }, { status: 400 })
  }

  const requestedInstance = body.instance?.trim()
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

  // Re-sign the unlock token with this instance's own secret — same pattern as
  // `consoleWriteFetch` in `actions/_lib.ts` and the upload route.
  const resignedToken = resignUnlockTokenFor(unlockToken as string, instance.token) ?? (unlockToken as string)

  const upstream = isCancel
    ? ({ cancel: true, snapshot: body.snapshot } as const)
    : ({ answers: body.answers!, snapshot: body.snapshot } as const)

  try {
    const result = await postAnswer(instance, station, short, resignedToken, upstream)

    if ('questionChanged' in result) {
      await audit('OK', { questionChanged: true, instance: instanceKey })
      return NextResponse.json({ questionChanged: true }, { status: 409 })
    }

    await audit(result.ok ? 'OK' : 'ERROR', {
      ok: result.ok,
      reason: result.ok ? undefined : (result as { ok: false; reason: string }).reason,
      cancel: isCancel,
      instance: instanceKey,
    })

    return NextResponse.json(result)
  } catch (error) {
    await audit('ERROR', { message: error instanceof Error ? error.message : String(error) })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' }, { status: 502 })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 500 })
  }
}
