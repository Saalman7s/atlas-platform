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
  ConsoleTranscriptEvent,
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

/** Last `(CODE-NN)` group in a session name, if it looks like a manager/worker code.
 * Matches patterns like `(BRD-M9)`, `(SMO-M33)`, `(CORE-M59)`, `(ONB-M1)`.
 * Returns `{ code, title }` where `title` has the code group removed and the
 * leading `مدیر — ` / `مدیر - ` prefix stripped, so callers can render them
 * separately — the code as a non-shrinking badge, the title in a truncated span.
 * No match ⇒ `{ code: null, title: name }`. */
const SESSION_CODE_RE = /\(([A-Z][A-Z0-9]+-[A-Z]+\d+[^)]*)\)\s*$/u
const MANAGER_PREFIX_RE = /^مدیر\s*[—\-]\s*/u

export function compactSessionTitle(name: string): { code: string | null; title: string } {
  const match = SESSION_CODE_RE.exec(name)
  if (!match) return { code: null, title: name }
  const code = match[1]
  const withoutCode = name.slice(0, match.index).replace(/[,،\s]+$/u, '').trim()
  const title = withoutCode.replace(MANAGER_PREFIX_RE, '').trim()
  return { code, title }
}
