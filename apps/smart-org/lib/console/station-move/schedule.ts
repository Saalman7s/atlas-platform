// lib/console/station-move/schedule.ts — SMO-M36 m5
// DB helpers for `StationSchedule`: loading, saving, and mapping station
// ids to the calling user's console instance.
//
// A "station" here is an instance-local key — `SESSION_CONSOLE_STATIONS`
// of one console (Decision 1). The user's `linuxUser` identifies which
// instance they own, and `stationsOfInstance` returns every configured
// station whose `getStationLinuxUser(id)` matches that owner.
// Stations with no linux-user mapping belong to the default instance
// (`saeed`) — that is what `getStationLinuxUser(id) === null` means here.

import { db } from '@/lib/db'
import { getConfiguredClaudeStations, getConfiguredConsoleStations, getStationLinuxUser } from '@/lib/ai/stations'

export interface StationRef {
  id: string
  label: string
}

/** Full schedule row as returned by `loadSchedule`. */
export interface ScheduleRow {
  weekday: number
  stations: string[]
  autoMove: boolean
}

/**
 * Returns every configured station whose linux-user mapping equals
 * `linuxUser` (Decision 1 of the pack spec).
 *
 * A station with no entry in `SMART_ORG_STATION_LINUX_USERS` has
 * `getStationLinuxUser(id) === null` and by convention belongs to the
 * default instance whose key is `'saeed'` — matches callers that set
 * `linuxUser = 'saeed'` without a mapping entry.
 *
 * Example: `saeed` owns `saeed`, `redman`, `zeynali` (all map to `saeed`);
 * `tech01` owns only `tech01` and `tech01-redman`.
 */
export function stationsOfInstance(linuxUser: string): StationRef[] {
  const all = [...getConfiguredClaudeStations(), ...getConfiguredConsoleStations()]
  const unique = new Map(all.map((station) => [station.id, station]))
  return [...unique.values()]
    .filter((s) => {
      const mapped = getStationLinuxUser(s.id)
      // null means "no mapping" ⇒ owned by default instance `saeed`
      return mapped !== null ? mapped === linuxUser : linuxUser === 'saeed'
    })
    .map((s) => ({ id: s.id, label: s.label }))
}

/**
 * Loads all 7 weekday rows for `userId`.  Missing rows get the default
 * `{ stations: [], autoMove: true }` — a missing day means "no move list,
 * but auto-move is on".  Returned array is always length 7, indexed 0–6.
 */
export async function loadSchedule(userId: string): Promise<ScheduleRow[]> {
  const rows = await db.stationSchedule.findMany({
    where: { userId },
    select: { weekday: true, stations: true, autoMove: true },
  })
  const byDay = new Map(rows.map((r) => [r.weekday, r]))
  return Array.from({ length: 7 }, (_, i) => {
    const row = byDay.get(i)
    return row ? { weekday: i, stations: row.stations, autoMove: row.autoMove } : { weekday: i, stations: [], autoMove: true }
  })
}

/**
 * Upserts the schedule for `userId`, one row per weekday in `days`.
 *
 * Guards:
 * - Any station id in `days` that is NOT in `stationsOfInstance(linuxUser)` ⇒ throws `Error`
 * - Duplicate station ids within a single day ⇒ throws `Error`
 * - `weekday` out of 0–6 ⇒ throws `Error`
 *
 * `byUserId` is stored as `updatedByUserId` (audit column, no FK).
 *
 * This function is intentionally **not** wrapped in a transaction across
 * all 7 upserts — each upsert is individually atomic and a partial write
 * on a crash is recoverable on the next save.  The UI always sends all 7.
 */
export async function saveSchedule(
  userId: string,
  days: ScheduleRow[],
  byUserId: string,
  linuxUser: string,
): Promise<void> {
  const allowed = new Set(stationsOfInstance(linuxUser).map((s) => s.id))

  for (const day of days) {
    if (day.weekday < 0 || day.weekday > 6 || !Number.isInteger(day.weekday)) {
      throw new Error(`saveSchedule: weekday ${day.weekday} is out of range 0–6`)
    }
    const seen = new Set<string>()
    for (const stationId of day.stations) {
      if (!allowed.has(stationId)) {
        throw new Error(`saveSchedule: station "${stationId}" is not in instance "${linuxUser}"`)
      }
      if (seen.has(stationId)) {
        throw new Error(`saveSchedule: duplicate station "${stationId}" on weekday ${day.weekday}`)
      }
      seen.add(stationId)
    }
  }

  for (const day of days) {
    await db.stationSchedule.upsert({
      where: { userId_weekday: { userId, weekday: day.weekday } },
      update: { stations: day.stations, autoMove: day.autoMove, updatedByUserId: byUserId },
      create: { userId, weekday: day.weekday, stations: day.stations, autoMove: day.autoMove, updatedByUserId: byUserId },
    })
  }
}
