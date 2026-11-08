// POST /api/public/console/auto-move — SMO-M37 m9. Ticked every 5 minutes
// by `scripts/station-auto-move.py` (systemd timer, one panel only — see
// `deploy/systemd/README.md`). `/api/public/**` already bypasses the
// session-cookie gate in `proxy.ts` (card's own note — not touched here);
// this route carries its OWN bearer check instead, independent of the
// session console's `SESSION_CONSOLE_TOKEN` and of the OWNER cookie gate
// every `/api/console/**` route uses.
//
// Auth style copied from `services/session-console/server.js`
// `isAuthorized`/`timingSafeTokenEquals`/`extractBearerToken` (card's
// `copy:` line) — sha256-then-`timingSafeEqual` so two different-length
// strings never short-circuit the comparison early.
//
// Decision 8 (`STATION_MOVE_PACK.md`): per quota-blocked session, pick the
// day's first station that is neither the current one nor itself limited,
// capped at `SMART_ORG_AUTOMOVE_MAX_PER_SESSION_PER_DAY` moves/day (counted
// from `ConsoleAuditLog` rows this route itself writes via `performMove`,
// trigger `'auto'`).
import { NextRequest, NextResponse } from 'next/server'
import { createHash, timingSafeEqual } from 'crypto'
import { db } from '@/lib/db'
import { listConsoleInstances } from '@/lib/console/instances'
import { getSessionsFor } from '@/lib/console/client'
import { loadSchedule } from '@/lib/console/station-move/schedule'
import { tehranWeekday } from '@/lib/console/station-move/weekday'
import { limitedStations, pickTarget, todayRow, QUOTA_DETAIL_RE } from '@/lib/console/station-move/targets'
import { performMove, type MoveResult } from '@/lib/console/station-move/perform'
import type { ConsoleInstance } from '@/lib/console/types'

export const dynamic = 'force-dynamic'

const MIN_TOKEN_LENGTH = 32
const DEFAULT_MAX_PER_SESSION_PER_DAY = 3

// --- Auth (session-console's `isAuthorized` pattern, verbatim shape) -------

function timingSafeTokenEquals(received: string, expected: string): boolean {
  // Hash first so two different-length tokens never compare buffers of
  // unequal length (which `timingSafeEqual` throws on) — same reasoning as
  // session-console's own helper.
  const a = createHash('sha256').update(received, 'utf8').digest()
  const b = createHash('sha256').update(expected, 'utf8').digest()
  return timingSafeEqual(a, b)
}

function extractBearerToken(req: NextRequest): string | null {
  const header = req.headers.get('authorization')
  if (!header || !header.startsWith('Bearer ')) return null
  const token = header.slice('Bearer '.length)
  return token || null
}

/**
 * `unset or <32 chars ⇒ 404` (card `must:`) — a short/missing token is
 * treated as "not configured", same 404 the route returns for a bad
 * bearer, so a misconfigured deployment never leaks "this endpoint
 * exists, your token is just wrong".
 */
function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.SMART_ORG_AUTOMOVE_TOKEN
  if (!expected || expected.length < MIN_TOKEN_LENGTH) return false
  const token = extractBearerToken(req)
  if (!token) return false
  return timingSafeTokenEquals(token, expected)
}

function autoMoveNotFound() {
  return NextResponse.json({ error: 'یافت نشد' }, { status: 404 })
}

// --- Tehran midnight (same Asia/Tehran, no-DST assumption as weekday.ts) ---

const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000

/** Start of "today" in Asia/Tehran, as a UTC `Date` — used as the lower
 * bound for the per-session daily move cap. Iran has not observed DST
 * since 1399 (2020), the same fixed-offset assumption `weekday.ts`'s
 * `Intl`-based `tehranWeekday()` already makes implicitly. */
function tehranMidnightUtc(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const map = new Map(parts.filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]))
  const y = Number(map.get('year'))
  const m = Number(map.get('month'))
  const d = Number(map.get('day'))
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0) - TEHRAN_OFFSET_MS)
}

// --- performMove result → skip reason string --------------------------------

function skipReasonFor(result: MoveResult): string {
  if ('queued' in result && result.queued) return result.reason ?? 'queued'
  if ('busy' in result && result.busy) return result.reason ?? 'busy'
  if ('quotaExhausted' in result && result.quotaExhausted) return 'quota_exhausted'
  if ('stoppedOnly' in result && result.stoppedOnly) return 'stopped_only'
  if ('error' in result) return result.error
  return 'unknown'
}

interface MovedEntry {
  instance: string
  short: string
  from: string
  to: string
}
interface SkippedEntry {
  short: string
  reason: string
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) return autoMoveNotFound()

  // Kill switch (card `must:`) — checked AFTER auth so an unauthorized
  // caller still gets the generic 404, never a hint the route is "just
  // disabled".
  if (process.env.SMART_ORG_AUTOMOVE_ENABLED !== '1') {
    return NextResponse.json({ enabled: false })
  }

  const envMax = Number(process.env.SMART_ORG_AUTOMOVE_MAX_PER_SESSION_PER_DAY)
  const maxPerDay = Number.isFinite(envMax) && envMax > 0 ? Math.trunc(envMax) : DEFAULT_MAX_PER_SESSION_PER_DAY

  const instances = listConsoleInstances()
  const instanceByKey = new Map<string, ConsoleInstance>(instances.map((i) => [i.key, i]))

  // getSessionsFor fans out and tolerates per-instance failures itself
  // (Promise.allSettled) — an unreachable console never blocks the others.
  const { sessions } = await getSessionsFor(instances)

  // Group rows by instance once — `limitedStations` (Decision 4/8) is
  // computed per instance, since a station key is instance-local
  // (Decision 1: never shared across instances).
  const rowsByInstance = new Map<string, typeof sessions>()
  for (const row of sessions) {
    const key = row.instance ?? ''
    const bucket = rowsByInstance.get(key)
    if (bucket) bucket.push(row)
    else rowsByInstance.set(key, [row])
  }

  const weekday = tehranWeekday()
  const midnight = tehranMidnightUtc()

  // Small per-tick caches — several blocked sessions on the same instance
  // share the same owning user and the same today-schedule row; no need to
  // re-query the DB for each one.
  const userIdByInstanceKey = new Map<string, string | null>()
  const scheduleByUserId = new Map<string, ReturnType<typeof todayRow>>()

  let checked = 0
  const moved: MovedEntry[] = []
  const skipped: SkippedEntry[] = []

  for (const row of sessions) {
    if (row.state !== 'blocked') continue
    if (!row.detail || !QUOTA_DETAIL_RE.test(row.detail)) continue
    checked++

    const short = row.id
    if (!short) {
      skipped.push({ short: '', reason: 'no_short_id' })
      continue
    }

    try {
      const instanceKey = row.instance ?? ''
      const instance = instanceByKey.get(instanceKey)
      if (!instance) {
        skipped.push({ short, reason: 'instance_not_found' })
        continue
      }

      let userId = userIdByInstanceKey.get(instanceKey)
      if (userId === undefined) {
        const user = await db.user.findFirst({ where: { linuxUser: instanceKey }, select: { id: true } })
        userId = user?.id ?? null
        userIdByInstanceKey.set(instanceKey, userId)
      }
      if (!userId) {
        skipped.push({ short, reason: 'user_not_found' })
        continue
      }

      let today = scheduleByUserId.get(userId)
      if (!today) {
        const schedule = await loadSchedule(userId)
        today = todayRow(schedule, weekday)
        scheduleByUserId.set(userId, today)
      }

      if (!today.autoMove) {
        skipped.push({ short, reason: 'auto_move_disabled' })
        continue
      }
      if (today.stations.length === 0) {
        skipped.push({ short, reason: 'no_schedule_today' })
        continue
      }

      // Daily cap (card `must:`) — counted from this route's own audit
      // trail, never trusted-but-unverified client state.
      const movesToday = await db.consoleAuditLog.count({
        where: {
          verb: 'MOVE',
          sessionShortId: short,
          at: { gte: midnight },
          argv: { contains: '"trigger":"auto"' },
        },
      })
      if (movesToday >= maxPerDay) {
        skipped.push({ short, reason: 'daily_cap_reached' })
        continue
      }

      const rowsForInstance = rowsByInstance.get(instanceKey) ?? []
      const limited = limitedStations(rowsForInstance.map((r) => ({ station: r.station, detail: r.detail ?? null })))
      const target = pickTarget(today.stations, row.station, limited)
      if (!target) {
        skipped.push({ short, reason: 'no_target' })
        continue
      }

      const result = await performMove({
        instance,
        station: row.station,
        short,
        to: target,
        wait: false,
        actorUserId: userId,
        trigger: 'auto',
      })

      if ('moved' in result && result.moved) {
        moved.push({ instance: instanceKey, short: result.short, from: result.from, to: result.to })
      } else {
        skipped.push({ short, reason: skipReasonFor(result) })
      }
    } catch (error) {
      // One session's failure (DB hiccup, unexpected shape) must never
      // abort the tick for every other blocked session in the fan-out —
      // same per-row isolation posture as `getSessionsFor`'s own
      // `Promise.allSettled`.
      skipped.push({ short, reason: error instanceof Error ? error.message : 'internal_error' })
    }
  }

  return NextResponse.json({ enabled: true, checked, moved, skipped })
}
