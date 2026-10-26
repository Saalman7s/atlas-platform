// Client-safe — no server-only imports (see card ۳۷'s note on the client bundle
// break from importing the auth barrel). Imported by session-list and session-detail.
import type { ConsoleSessionRow } from '../types'

/** Four canonical display classes that drive badge colour. */
export type SessionClass = 'question' | 'disconnected' | 'active' | 'calm'

/**
 * Map each class to the Badge variant that renders it.
 *
 * | class         | variant       | colour  | meaning                         |
 * |---------------|---------------|---------|---------------------------------|
 * | question      | warning       | yellow  | blocked (waiting for human)         |
 * | disconnected  | destructive   | red     | failed / no process / limit hit |
 * | active        | success       | green   | working                         |
 * | calm          | secondary     | grey    | idle / done / stopped           |
 */
export const SESSION_CLASS_BADGE: Record<
  SessionClass,
  'warning' | 'destructive' | 'success' | 'secondary'
> = {
  question:     'warning',
  disconnected: 'destructive',
  active:       'success',
  calm:         'secondary',
}

/** Regex that catches Claude's session-limit and memory-pressure retire reasons. */
const LIMIT_RE = /session limit|hit your limit|low memory/i

/**
 * Pure classification used to drive badge colour and row styling.
 *
 * Decision tree (evaluated top-to-bottom; first match wins):
 *
 * 1. `state === 'failed'`                              → disconnected (red)
 * 2. `detail` matches /session limit|hit your limit|low memory/i → disconnected (red)
 * 3. `state === 'blocked'` (pid or not)                → question (yellow)
 * 5. `state === 'working'`                             → active (green)
 * 6. everything else (idle / done / stopped / unknown) → calm (grey)
 */
export function classifySession(row: ConsoleSessionRow): SessionClass {
  const { state, detail } = row
  if (state === 'failed') return 'disconnected'
  if (detail && LIMIT_RE.test(detail)) return 'disconnected'
  // `blocked` = waiting for a human. Most such background sessions have NO pid
  // (the process exited while waiting; `claude attach`/resume brings it back) —
  // measured on `claude agents --json --all`, so pid must not decide the colour.
  if (state === 'blocked') return 'question'
  if (state === 'working') return 'active'
  return 'calm'
}
