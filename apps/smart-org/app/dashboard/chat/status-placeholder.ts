/**
 * SMO-M34/D — Pure function: turns `row.detail` into a Composer placeholder.
 *
 * Rules (card):
 *  1. detail has a Persian character → "منتظر پیام شما — <detail>"
 *  2. detail is a known English CLI string → map to its Persian equivalent
 *  3. everything else (no detail, unknown English) → "منتظر پیام شما…"
 *
 * "Known English" values are the ones the Claude CLI injects into
 * `state.detail` (measured by session-classify.ts's LIMIT_RE):
 *   - session limit / hit your limit → سقف مصرف سشن
 *   - low memory / retired due to low memory → حافظه‌ی دستگاه کم بود
 *
 * The function is pure and has no side-effects, making it trivially
 * testable without a React environment.
 */
import type { ConsoleSessionRow } from '@/lib/console/types'

/** Unicode range that covers Arabic/Persian script. */
const PERSIAN_RE = /[؀-ۿ]/

/** Claude's own limit / memory-pressure retire reasons (mirrors LIMIT_RE in
 *  session-classify.ts — kept as a separate constant here so the two files
 *  can evolve independently). */
const LIMIT_RE = /session limit|hit your limit/i
const LOW_MEM_RE = /low memory/i

const BASE = 'منتظر پیام شما'

/**
 * Returns the placeholder string for the Composer when the session is in a
 * blocked / waiting state.
 *
 * @param row - the current session row (may be null/undefined when the
 *   session list hasn't loaded yet — returns the plain default in that case).
 */
export function statusPlaceholder(row: ConsoleSessionRow | null | undefined): string {
  const detail = row?.detail ?? ''

  if (!detail) return `${BASE}…`

  // Rule 1: contains a Persian character → surface as-is
  if (PERSIAN_RE.test(detail)) return `${BASE} — ${detail}`

  // Rule 2: known English CLI strings → map to Persian
  if (LIMIT_RE.test(detail)) return `${BASE} — سقف مصرف سشن پر شده است`
  if (LOW_MEM_RE.test(detail)) return `${BASE} — حافظه‌ی دستگاه کم بود`

  // Rule 3: unknown English or other — omit the detail to avoid raw ASCII on screen
  return `${BASE}…`
}
