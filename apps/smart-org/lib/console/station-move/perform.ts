// lib/console/station-move/perform.ts — SMO-M37 m6
// `performMove` — called by the panel route (m6) and the auto-move tick
// (m9). No gate/nonce logic here — those live in the route layer only.
// m9 reuses this function directly with trigger:'auto'.

import { db } from '@/lib/db'
import { consoleWriteFetch, ConsoleUpstreamError } from '@/app/api/console/actions/_lib'
import { logConsoleAudit } from '@/lib/console/audit'
import { issueUnlockToken } from '@/lib/console/auth'
import type { ConsoleInstance } from '@/lib/console/types'

// --- Typed return union (Decision 7 of STATION_MOVE_PACK.md) ----------------

export type MoveResult =
  | { success: true; moved: true; from: string; to: string; short: string; sessionId?: string; idle?: boolean }
  | { success: true; queued: true; reason?: string }
  | { success: false; busy: true; reason?: string }
  | { success: false; quotaExhausted: true; error: string }
  | { success: false; stoppedOnly: true; error: string }
  | { success: false; error: string }

// --- Params -----------------------------------------------------------------

export interface PerformMoveParams {
  instance: ConsoleInstance
  station: string
  short: string
  to: string
  wait: boolean
  actorUserId: string
  trigger: 'manual' | 'auto'
  ip?: string | null
  ua?: string | null
}

// ----------------------------------------------------------------------------

/**
 * Posts `/sessions/${station}/${short}/move` with `{to, wait}` via
 * `consoleWriteFetch`, writes one `MOVE` audit row, and on 200 updates
 * `ChatConversation` where `consoleInstance=instance, consoleStation=station,
 * consoleShortId=short` ⇒ `consoleStation=to` (and `consoleShortId` if the
 * console returned a different `short`). Returns a typed union mirroring
 * Decision 7.
 *
 * No gate / nonce inside — callers own that layer.
 */
export async function performMove({
  instance,
  station,
  short,
  to,
  wait,
  actorUserId,
  trigger,
  ip,
  ua,
}: PerformMoveParams): Promise<MoveResult> {
  const instanceKey = instance.key

  const unlockToken = issueUnlockToken(actorUserId, 'destructive')

  try {
    const { status, json } = await consoleWriteFetch(instance, `/sessions/${station}/${short}/move`, unlockToken, {
      to,
      wait,
    })

    // Determine from and idle from the console response
    const from = (json?.from as string | undefined) ?? station
    const idle = (json?.idle as boolean | undefined) ?? undefined
    const upstreamShort = (json?.short as string | undefined) ?? short
    const sessionId = (json?.sessionId as string | undefined) ?? undefined

    // --- Audit row ----------------------------------------------------------
    const auditArgv: Record<string, unknown> = {
      from,
      to,
      wait,
      trigger,
      upstreamStatus: status,
    }
    if (json?.reason !== undefined) auditArgv.reason = json.reason
    if (idle !== undefined) auditArgv.idle = idle
    if (json?.stoppedOnly !== undefined) auditArgv.stoppedOnly = json.stoppedOnly

    await logConsoleAudit({
      actorUserId,
      actorIp: ip ?? null,
      userAgent: ua ?? null,
      station,
      sessionShortId: short,
      verb: 'MOVE',
      result: status === 200 ? 'OK' : 'ERROR',
      argv: { ...auditArgv, instance: instanceKey, scope: undefined },
    })

    // --- Map responses (Decision 7) -----------------------------------------

    if (status === 202) {
      // Queued — session busy but wait:true
      return { success: true, queued: true, reason: (json?.reason as string | undefined) ?? undefined }
    }

    if (status === 409) {
      const error = json?.error as string | undefined
      if (error === 'station_quota_exhausted') {
        return { success: false, quotaExhausted: true, error: 'ایستگاه مقصد هم سقف خورده است' }
      }
      // session_busy, already_on_station, move_in_progress
      return { success: false, busy: true, reason: (json?.reason as string | undefined) ?? undefined }
    }

    if (status === 502) {
      if (json?.stoppedOnly === true) {
        return { success: false, stoppedOnly: true, error: 'سشن متوقف شده است و می‌توان دوباره منتقل کرد' }
      }
      if (json?.quota) {
        return { success: false, quotaExhausted: true, error: 'ایستگاه مقصد هم سقف خورده است' }
      }
      return { success: false, error: (json?.error as string | undefined) ?? 'خطای کنسول' }
    }

    if (status !== 200) {
      return { success: false, error: (json?.error as string | undefined) ?? 'خطای کنسول' }
    }

    // 200 — move succeeded — update ChatConversation
    await db.chatConversation.updateMany({
      where: {
        consoleInstance: instanceKey,
        consoleStation: station,
        consoleShortId: short,
      },
      data: {
        consoleStation: to,
        consoleShortId: upstreamShort,
      },
    })

    return { success: true, moved: true, from, to, short: upstreamShort, sessionId, idle }
  } catch (error) {
    await logConsoleAudit({
      actorUserId,
      actorIp: ip ?? null,
      userAgent: ua ?? null,
      station,
      sessionShortId: short,
      verb: 'MOVE',
      result: 'ERROR',
      argv: { from: station, to, wait, trigger, message: error instanceof Error ? error.message : String(error) },
    })
    if (error instanceof ConsoleUpstreamError) {
      return { success: false, error: 'کنسول در دسترس نیست' }
    }
    return { success: false, error: 'خطای غیرمنتظره' }
  }
}
