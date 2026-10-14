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
