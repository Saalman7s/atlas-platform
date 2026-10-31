// POST /api/console/actions/wake — card ۴۸'s verb, driving card ۴۷'s
// `POST /sessions/:station/:short/wake` on `services/session-console`.
// Same gate/CSRF/nonce/step-up shape as `stop`/`successor` (copied from
// `successor/route.ts`), with the one explicit difference the card calls
// out: 🔴 NO `console.successor.approve` check. `successor`'s approval
// gate exists because that verb forges a NEW chain member (Saeed's A3
// restriction: "a fresh chain only by me"). `wake` never does that — it
// returns the SAME session, same id, same history (card ۴۷ rule ۵: a
// `working`/`pid` session is refused upstream specifically so this can
// never become a second chain). The unlock class is still `spawn` because
// a process genuinely gets spawned, but the extra human-approval step
// successor needs for "a new chain exists now" has nothing to approve
// here.
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  verifyUnlockToken,
  UNLOCK_COOKIE,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { isValidStation, isValidShortId, consoleWriteFetch, clientIp, ConsoleUpstreamError } from '../_lib'
// Single source of truth for the code ⇒ Persian-sentence table (card ۴۸'s
// own translation requirement): this route calls it too, not just the
// dialog, so a plain `curl` against this endpoint ALSO shows the Persian
// sentence directly — never just a bare `code` a human has to look up.
// Safe to import server-side: `strings.ts`/`console/strings.ts` have no
// `'use client'` directive and no server-only import.
import { wakeErrorMessage } from '@/app/dashboard/console/_actions/strings'

export const dynamic = 'force-dynamic'

interface WakeBody {
  station?: string
  short?: string
  confirmNoProcess?: boolean
  /** کارت ۶۲: نمونه‌ی هدف — بی این فیلد (UI کارت ۶۶ هنوز نمی‌فرستدش)
   * پیش‌فرض نمونه‌ی پیش‌فرض/پس‌روی‌سازگار است. */
  instance?: string
}

/**
 * Upstream codes (card ۴۷) that carry useful structured data beyond a flat
 * "it failed" — forwarded here as typed fields so `_actions/strings.ts`
 * can build the exact Persian sentence the card asks for (two numbers in
 * Persian digits for `insufficient_memory`, the raw `state` for
 * `not_wakeable`, the optional reset time for `station_quota_exhausted`).
 * No status code and no upstream error string ever reaches the screen
 * un-translated — that translation happens client-side in
 * `wakeErrorMessage` (`_actions/strings.ts`), same split the codebase
 * already uses for `chatErrorMessage` (`dashboard/chat/strings.ts`).
 */
function wakeErrorPayload(status: number, json: Record<string, unknown> | null) {
  const upstreamCode = (json?.error as string) ?? 'unknown'
  switch (upstreamCode) {
    case 'session_running':
      return { success: false as const, code: 'session_running' as const, error: wakeErrorMessage('session_running') }
    case 'needs_confirmation':
      return { success: false as const, code: 'needs_confirmation' as const, error: wakeErrorMessage('needs_confirmation') }
    case 'not_wakeable': {
      const state = (json?.state as string) ?? null
      return { success: false as const, code: 'not_wakeable' as const, state, error: wakeErrorMessage('not_wakeable', { state }) }
    }
    case 'missing_respawn_flags':
      return { success: false as const, code: 'missing_respawn_flags' as const, error: wakeErrorMessage('missing_respawn_flags') }
    case 'insufficient_memory': {
      const availableMb = (json?.availableMb as number | null) ?? null
      const requiredMb = (json?.requiredMb as number | null) ?? null
      return {
        success: false as const,
        code: 'insufficient_memory' as const,
        availableMb,
        requiredMb,
        error: wakeErrorMessage('insufficient_memory', { availableMb, requiredMb }),
      }
    }
    case 'station_quota_exhausted': {
      const quota = json?.quota as { resetTime24h?: string | null } | undefined
      const resetTime24h = quota?.resetTime24h ?? null
      return {
        success: false as const,
        code: 'station_quota_exhausted' as const,
        resetTime24h,
        error: wakeErrorMessage('station_quota_exhausted', { resetTime24h }),
      }
    }
    case 'session_not_found':
      return { success: false as const, code: 'session_not_found' as const, error: wakeErrorMessage('session_not_found') }
    case 'write_rate_limited':
    case 'wake_rate_limited':
    case 'wake_daily_limit':
      return { success: false as const, code: 'wake_rate_limited' as const, error: wakeErrorMessage('wake_rate_limited') }
    default:
      return { success: false as const, code: 'unknown' as const, error: `خطای کنسول (${status})` }
  }
}

/** Upstream HTTP statuses this route trusts and forwards as-is — anything
 * else (a shape card ۴۷ never documented) degrades to `502`, same
 * fallback posture `stop`/`successor` already use for unhandled upstream
 * responses, so a future upstream change fails loud in logs rather than
 * silently returning a wrong status to the panel. */
const KNOWN_ERROR_STATUSES = new Set([404, 409, 429, 502, 503])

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

  const body = (await req.json().catch(() => null)) as WakeBody | null
  const station = body?.station?.trim()
  const short = body?.short?.trim()
  const confirmNoProcess = body?.confirmNoProcess === true

  if (!station || !short || !isValidStation(station) || !isValidShortId(short)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'WAKE',
      result: 'ERROR',
      argv: { reason: 'invalid_input' },
    })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  const unlockToken = req.cookies.get(UNLOCK_COOKIE)?.value ?? null
  const unlock = verifyUnlockToken(unlockToken, gate.user.id, 'spawn')
  if (!unlock) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'WAKE',
      result: 'DENY',
      argv: { station, short, confirmNoProcess, reason: 'no_unlock' },
    })
    return NextResponse.json(
      { success: false, error: 'نیاز به تایید دومرحله‌ای', requiresUnlock: true, verbClass: 'spawn' },
      { status: 403 }
    )
  }

  const instanceKey = body?.instance?.trim() || defaultInstanceKey()
  if (!assertInstanceInScope(gate, instanceKey)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'WAKE',
      result: 'ERROR',
      argv: { station, short, confirmNoProcess, reason: 'instance_out_of_scope', instance: instanceKey, scope: gate.scope.kind },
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
      verb: 'WAKE',
      result: 'ERROR',
      argv: { station, short, confirmNoProcess, reason: 'not_configured', instance: instanceKey },
    })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  // Row ۱ of the card's two audit rows — the local decision to proceed,
  // BEFORE the upstream call (never after: if the process dies here, the
  // audit trail still shows the attempt was authorized).
  await logConsoleAudit({
    actorUserId: gate.user.id,
    actorIp: ip,
    userAgent: ua,
    station,
    sessionShortId: short,
    verb: 'WAKE',
    result: 'OK',
    argv: { station, short, confirmNoProcess, instance: instanceKey, scope: gate.scope.kind },
  })

  try {
    const { status, json } = await consoleWriteFetch(instance, `/sessions/${station}/${short}/wake`, unlockToken as string, {
      confirmNoProcess,
    })

    // Row ۲ — after the upstream call, with its status and whatever
    // evidence it returned. `woken` is `null` on any non-200 (the upstream
    // never claimed success), never defaulted to `false` here — `false`
    // is reserved for the upstream's own "command ran, no evidence yet".
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'WAKE',
      result: status === 200 ? 'OK' : 'ERROR',
      argv: {
        station,
        short,
        confirmNoProcess,
        upstreamStatus: status,
        woken: (json?.woken as boolean) ?? null,
        instance: instanceKey,
        scope: gate.scope.kind,
      },
    })

    if (status === 200) {
      if (json?.woken === true) {
        return NextResponse.json({ success: true, woken: true, state: json?.state ?? null, pid: json?.pid ?? null })
      }
      return NextResponse.json({ success: true, woken: false, reason: (json?.reason as string) ?? null })
    }

    const payload = wakeErrorPayload(status, json)
    const httpStatus = KNOWN_ERROR_STATUSES.has(status) ? status : 502
    return NextResponse.json(payload, { status: httpStatus })
  } catch (error) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'WAKE',
      result: 'ERROR',
      argv: {
        station,
        short,
        confirmNoProcess,
        message: error instanceof Error ? error.message : String(error),
      },
    })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, code: 'unknown', error: 'کنسول در دسترس نیست' }, { status: 200 })
    }
    return NextResponse.json({ success: false, code: 'unknown', error: 'خطای غیرمنتظره' }, { status: 200 })
  }
}
