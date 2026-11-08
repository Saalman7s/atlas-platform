// lib/console/station-move/targets.ts — SMO-M36 m5 (pure, no DB)
// Quota-based target selection for the «انتقال» button and auto-move tick.
//
// Decision 4 (pack spec): the quota-detail regex is wider than
// `services/session-console/lib/quota.js`'s `detectQuotaExhaustion`
// pattern.  `isQuotaDetail` in quota.js was added in m2 and uses
// QUOTA_DETAIL_PATTERN.  We mirror the EXACT same regex here — the panel
// cannot import console JS (node_modules live on a different volume and
// would not resolve), so this is a deliberate, documented duplication.
//
// If quota.js's pattern ever changes, this constant must change too —
// that is enforced by the card's `must:` rule citing the source.

import type { ScheduleRow, StationRef } from './schedule'

/**
 * Same regex as `services/session-console/lib/quota.js` `isQuotaDetail`.
 * Matches live `state.json` detail strings like:
 *   "You've hit your weekly limit · resets 9:30am (Asia/Tehran)"
 *   "usage limit reached"
 *   "session limit"
 * Pattern: `/session limit|hit your [a-z0-9 -]*limit|usage limit/i`
 */
export const QUOTA_DETAIL_RE = /session limit|hit your [a-z0-9 -]*limit|usage limit/i

/** A station augmented with its quota-limited flag for the move dialog. */
export interface TargetStation extends StationRef {
  limited: boolean
}

/**
 * Returns every station id that is "limited" today — a station is limited
 * when at least one `state.json` detail on that station matches
 * `QUOTA_DETAIL_RE`.
 *
 * `rows` is an array of `{ station: string; detail?: string }` live
 * session states fetched from the console.  The same station can appear
 * multiple times; it is considered limited if ANY of its rows match.
 *
 * Returns the set of limited station ids (may be empty).
 */
export function limitedStations(rows: Array<{ station: string; detail?: string | null }>): Set<string> {
  const limited = new Set<string>()
  for (const row of rows) {
    if (row.detail && QUOTA_DETAIL_RE.test(row.detail)) {
      limited.add(row.station)
    }
  }
  return limited
}

/**
 * Picks the first move target for a session on `current` station.
 *
 * Rules (Decision 8 / auto-move spec):
 * 1. Must be in `todayStations` (the user's ordered list for today).
 * 2. Must NOT be `current`.
 * 3. Must NOT be in `limited`.
 *
 * Returns the first station that satisfies all three, or `null` if none.
 *
 * `todayStations` is the ordered list from `ScheduleRow.stations`.
 * `limited` is the result of `limitedStations(...)`.
 */
export function pickTarget(
  todayStations: string[],
  current: string,
  limited: Set<string>,
): string | null {
  for (const id of todayStations) {
    if (id !== current && !limited.has(id)) return id
  }
  return null
}

/**
 * Builds the `targets` array for the `move-targets` API response —
 * every station in `todayStations` except `current`, annotated with
 * whether it is currently limited.
 *
 * `allStations` is the full labeled list for the instance (from
 * `stationsOfInstance`), used to supply the `label`.  A station id in
 * `todayStations` that has no entry in `allStations` is included with
 * `label === id` (defensive, never expected in practice).
 */
export function buildTargetList(
  todayStations: string[],
  current: string,
  limited: Set<string>,
  allStations: StationRef[],
): TargetStation[] {
  const labelMap = new Map(allStations.map((s) => [s.id, s.label]))
  return todayStations
    .filter((id) => id !== current)
    .map((id) => ({
      id,
      label: labelMap.get(id) ?? id,
      limited: limited.has(id),
    }))
}

/**
 * Convenience: build the full `ScheduleRow` for today from `loadSchedule`'s
 * result — returns the row for `weekday`, or the default empty row when no
 * row was saved.
 */
export function todayRow(schedule: ScheduleRow[], weekday: number): ScheduleRow {
  return schedule.find((r) => r.weekday === weekday) ?? { weekday, stations: [], autoMove: true }
}
