// lib/ai/stations.ts — route 1's station list (card 18), entirely app-side
// config (SMART_ORG_CLAUDE_STATIONS). This app never talks to the gateway
// to learn the list — it is the one piece of route-1 config the app itself
// owns, because the picker (card 10) and `GET /api/chat/stations` both need
// it before any conversation (and therefore any gateway call) exists.
export interface ClaudeStation {
  id: string
  label: string
}

/**
 * Parses `SMART_ORG_CLAUDE_STATIONS`, e.g.
 * `saeed:ایستگاه سعید,redman:ایستگاه redman`. Empty/unset ⇒ `[]` (no
 * picker, old single-route-1 flow unchanged — card's explicit fallback).
 * A malformed entry (no `:`, empty id) is skipped, never thrown — a typo
 * in one entry must not take down every other station nor crash the route.
 */
export function getConfiguredClaudeStations(): ClaudeStation[] {
  const raw = process.env.SMART_ORG_CLAUDE_STATIONS
  if (!raw) return []

  const stations: ClaudeStation[] = []
  for (const entry of raw.split(',')) {
    const trimmed = entry.trim()
    if (!trimmed) continue
    const sep = trimmed.indexOf(':')
    if (sep <= 0) continue
    const id = trimmed.slice(0, sep).trim()
    const label = trimmed.slice(sep + 1).trim() || id
    if (!id) continue
    stations.push({ id, label })
  }
  return stations
}

/** Stations available to the session console, independent of Claude chat routing. */
export function getConfiguredConsoleStations(): ClaudeStation[] {
  const raw = process.env.SMART_ORG_CONSOLE_STATIONS
  if (!raw) return []

  const stations: ClaudeStation[] = []
  for (const entry of raw.split(',')) {
    const trimmed = entry.trim()
    if (!trimmed) continue
    const sep = trimmed.indexOf(':')
    if (sep <= 0) continue
    const id = trimmed.slice(0, sep).trim()
    const label = trimmed.slice(sep + 1).trim() || id
    if (id) stations.push({ id, label })
  }
  return stations
}

export function getConsoleStationLabel(id: string): string {
  return getConfiguredConsoleStations().find((station) => station.id === id)?.label
    ?? getConfiguredClaudeStations().find((station) => station.id === id)?.label
    ?? id
}

export function isKnownClaudeStation(id: string): boolean {
  return getConfiguredClaudeStations().some((s) => s.id === id)
}

/**
 * The station-pool's reserved id (`station-pool/DESIGN.md` §۱ decision ۲):
 * picking "pool" means the gateway itself chooses the real station, and
 * that real station's name is never shown in the picker or anywhere else
 * client-side — `lib/ai/staff-access.ts` (card ۱۷) defines the same
 * literal for its own grant-table validation; duplicated here, not
 * imported, because that file imports `isKnownClaudeStation` FROM this
 * one — importing back would be circular. If this ever needs to change,
 * it changes in both places together.
 *
 * Deliberately NOT added to `getConfiguredClaudeStations()`'s output and
 * NEVER read from `SMART_ORG_CLAUDE_STATIONS`: `pool` is not a real
 * station, it must never be injected into that env var, and
 * `isKnownClaudeStation('pool')` must keep meaning exactly what every one
 * of its other callers already takes it to mean — "a real, named Claude
 * Code station" — so this id gets its own acceptance function instead of
 * widening that one's contract.
 */
export const POOL_STATION_ID = 'pool'

/** Persian label for the pool entry in the picker (card ۳۶) — a code
 * constant, not env, so it can never silently diverge per deployment the
 * way a named station's label legitimately can. */
export const POOL_STATION_LABEL = 'استخر ایستگاه‌ها'

/**
 * `station` acceptance for every PICKER/CREATE path that must also accept
 * the pool, without touching `isKnownClaudeStation`'s existing meaning —
 * its other callers (`staff-access.ts`'s `isValidStaffStation`, this
 * file's own doc comment) still mean "a real, named station" by it.
 */
export function isSelectableStation(id: string): boolean {
  return id === POOL_STATION_ID || isKnownClaudeStation(id)
}

// ── Card ۶۳: linux-user gate ─────────────────────────────────────────────

/**
 * Whether the per-user linux-user gate (card ۶۳) is active. True iff
 * `SMART_ORG_STATION_LINUX_USERS` is set and non-empty.
 *
 * When false the gate is completely off: `requireRouteOneAccess` behaves
 * bit-for-bit as it did before card ۶۳ — no regression for a deployment
 * that has not yet added this env var.
 */
export function isLinuxUserGateActive(): boolean {
  const raw = process.env.SMART_ORG_STATION_LINUX_USERS
  return !!(raw && raw.trim())
}

/**
 * Parses `SMART_ORG_STATION_LINUX_USERS`, e.g.
 * `saeed=saeed,redman=saeed,zeynali=saeed,tech01=tech01`.
 * Format: `stationId=linuxUsername` pairs, comma-separated (same shape as
 * `SESSION_CONSOLE_STATIONS`). n→1: multiple station ids can map to the
 * same linux username (saeed/redman/zeynali all map to `saeed`).
 *
 * Returns the linux username for `stationId`, or `null` when the station
 * is not in the map. 🔴 No fallback to the station name itself —
 * `redman` maps to `saeed`, NOT to `redman`. A station not in the map is
 * an unknown station, not a pass-through.
 *
 * Callers should first check `isLinuxUserGateActive()` before using this;
 * when the gate is off this function still works but its return value is
 * irrelevant.
 *
 * A malformed entry (no `=`, empty id or value) is skipped, never thrown.
 */
export function getStationLinuxUser(stationId: string): string | null {
  const raw = process.env.SMART_ORG_STATION_LINUX_USERS
  if (!raw) return null

  for (const entry of raw.split(',')) {
    const trimmed = entry.trim()
    if (!trimmed) continue
    const sep = trimmed.indexOf('=')
    if (sep <= 0) continue
    const id = trimmed.slice(0, sep).trim()
    const user = trimmed.slice(sep + 1).trim()
    if (!id || !user) continue
    if (id === stationId) return user
  }
  return null
}
