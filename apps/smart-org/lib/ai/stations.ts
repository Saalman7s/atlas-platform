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
