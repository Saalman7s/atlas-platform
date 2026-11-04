// Shapes this page's client components read from `app/api/console/sessions/**`
// (card ۲۸). Declared locally, same reasoning as `../chat/types.ts`: no
// server-only type crosses into the client bundle. The wire shapes
// themselves live in `@/lib/console/types` (card ۲۸'s own lib path) and are
// re-exported here so component files only need one import source.
export type {
  ConsoleSessionRow,
  ConsoleSessionState,
  ConsoleTimelineLine,
  ConsoleTranscriptMessage,
  ConsoleTranscriptFile,
  ConsoleTimelineSseEvent,
} from '@/lib/console/types'

import { isConsoleStationError, type ConsoleSessionRow } from '@/lib/console/types'

export interface ConsoleSessionsResponse {
  success: boolean
  configured: boolean
  sessions?: unknown
  error?: string
}

export interface ConsoleTranscriptResponse {
  success: boolean
  messages?: unknown
  error?: string
}

/** The usable rows (drops the per-station `{station, error}` shape into a
 * separate list, so the main list never has to branch on row shape). */
export function splitSessionRows(rows: ConsoleSessionRow[]): {
  sessions: ConsoleSessionRow[]
  stationErrors: ConsoleSessionRow[]
} {
  const sessions: ConsoleSessionRow[] = []
  const stationErrors: ConsoleSessionRow[] = []
  for (const row of rows) {
    if (isConsoleStationError(row)) stationErrors.push(row)
    else sessions.push(row)
  }
  return { sessions, stationErrors }
}

/** "blocked" first (card's 🔴 rule — the only way to notice a session is
 * waiting on Saeed), then `working`, then everything else, each group
 * newest-looking first by name (stable, no timestamp to sort by here). */
const STATE_RANK: Record<string, number> = { blocked: 0, working: 1, idle: 2, done: 3, stopped: 4, failed: 4 }

export function sortSessionRows(rows: ConsoleSessionRow[]): ConsoleSessionRow[] {
  return [...rows].sort((a, b) => {
    const ra = STATE_RANK[a.state ?? ''] ?? 5
    const rb = STATE_RANK[b.state ?? ''] ?? 5
    if (ra !== rb) return ra - rb
    return (a.name ?? '').localeCompare(b.name ?? '')
  })
}

export function shortenCwd(cwd: string | undefined, maxLen = 36): string {
  if (!cwd) return '—'
  if (cwd.length <= maxLen) return cwd
  const parts = cwd.split('/').filter(Boolean)
  if (parts.length <= 2) return `…${cwd.slice(-maxLen)}`
  return `…/${parts.slice(-2).join('/')}`
}
