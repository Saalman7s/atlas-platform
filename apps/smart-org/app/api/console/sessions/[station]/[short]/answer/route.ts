// POST /api/console/sessions/:station/:short/answer — card SMO-M29/6B.
// Submits an answer (or cancel) for a pending AskUserQuestion turn.
//
// Security posture: identical to the actions/message route —
//   • CSRF origin check
//   • console gate (must be authenticated with a valid device)
//   • CSRF nonce (one-time, consumed per-request)
//   • unlock-token of class `write`, minted directly off the gate
//     (SMO-M30/7 — no separate OTP step-up; see gate.ts/token.ts)
//   • resign token for the target instance (each instance has its own secret)
//   • audit log on every request (OK / DENY / ERROR)
//
// Body shapes (from card spec):
//   { answers: number[][], freeTexts?: (string|null)[], snapshot: string } — normal answer
//   { cancel: true, snapshot: string }           — user cancelled the dialog
//
// `freeTexts[i]` (SMO-M31/10c) is the "دیگر" option's typed text for question
// i — non-empty, ≤4000 chars, or null/absent when that question didn't use it.
// SMO-M34/D: cap raised from 500 → 4000 to match config.maxFreeTextChars.
// Validated here (mirrors session-console's own `handleAnswer` check) so a
// malformed body never even reaches the upstream pty attach.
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
  issueUnlockToken,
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

/** Same ceiling as session-console's own `config.maxFreeTextChars`. SMO-M34/D: 500 → 4000. */
const MAX_FREE_TEXT_CHARS = 4000

interface AnswerBody {
  answers?: number[][]
  freeTexts?: (string | null)[]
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

  // SMO-M30/7: answer is a write verb — the token is minted directly off
  // the gate now (no separate OTP step-up cookie to check/fail on).
  const unlockToken = issueUnlockToken(gate.user.id, 'write')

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

  // SMO-M31/10c: `freeTexts`, when present, must line up 1:1 with `answers`
  // and every present entry non-empty and within the shared ceiling — same
  // check session-console's `handleAnswer` repeats on its own side, caught
  // earlier here so a bad body never reaches the pty attach at all.
  if (!isCancel && body.freeTexts !== undefined) {
    const freeTexts = body.freeTexts
    const valid =
      Array.isArray(freeTexts) &&
      freeTexts.length === body.answers!.length &&
      freeTexts.every(
        (t) => t === null || t === undefined || (typeof t === 'string' && t.length > 0 && t.length <= MAX_FREE_TEXT_CHARS),
      )
    if (!valid) {
      await audit('DENY', { reason: 'invalid_free_texts' })
      return NextResponse.json({ success: false, error: 'ورودی نامعتبر: freeTexts نامعتبر است' }, { status: 400 })
    }
  }

  // کارت SMO-M32/5: instance از query param خوانده می‌شود (همان الگوی upload
  // route) چون UI ی `session-chat.tsx` آن را به‌صورت `?instance=` می‌فرستد،
  // نه در body. برای سازگاری عقب‌رو body.instance هم قبول می‌شود — یک بدنه‌ی
  // تازه‌ای که هر دو را ندارد به defaultInstanceKey می‌افتد (رفتار قبلی).
  const requestedInstance = req.nextUrl.searchParams.get('instance')?.trim() || body.instance?.trim()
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
    : ({ answers: body.answers!, freeTexts: body.freeTexts, snapshot: body.snapshot } as const)

  try {
    const result = await postAnswer(instance, station, short, resignedToken, upstream)

    if ('questionChanged' in result) {
      // SMO-M33/8 item 2: propagate the upstream's error code into the
      // audit log and the client response so the panel can show a distinct
      // Persian message per reason (question_changed / question_shape_unknown
      // / answer_in_progress / …) rather than one generic "پرسش تغییر کرد".
      await audit('OK', { questionChanged: true, code: result.code, instance: instanceKey })
      return NextResponse.json({ questionChanged: true, code: result.code }, { status: 409 })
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
