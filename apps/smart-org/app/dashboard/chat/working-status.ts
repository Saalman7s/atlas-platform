/**
 * Pure helpers for the "in-progress" working indicator in session-chat.
 *
 * Extracted so the filter predicate and time formatter can be tested in
 * `__checks__/working-filter.check.ts` without importing React.
 */

/**
 * Returns true when a timeline line is a pure working-state heartbeat that
 * should be suppressed from the chat message list and replaced by the
 * animated indicator at the bottom of the list instead.
 *
 * The rule: `state === 'working'` AND `text` is absent or empty.
 * `detail` is an internal progress note written by the agent (e.g.
 * "Running cd …"), never a user-facing message, so it does NOT prevent
 * suppression. Only a non-empty `text` field means "this is a real message
 * the user should read."
 */
export function isWorkingStatusLine(line: { state?: string; text?: string }): boolean {
  return line.state === 'working' && !line.text
}

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

function toPersianDigitsLocal(n: string): string {
  return n.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)])
}

/**
 * Format an elapsed duration (in whole seconds) as a compact Persian string.
 *   < 60 s   →  ۰۰:۴۵
 *   ≥ 60 s   →  ۱:۲۳:۴۵   (omits leading zero on the hour)
 *
 * Uses Persian digits throughout; digits are LTR data inside an RTL context
 * (wrap with `dir="ltr"` in the render).
 */
export function formatElapsedTimeFa(totalSeconds: number): string {
  const s = totalSeconds % 60
  const m = Math.floor(totalSeconds / 60) % 60
  const h = Math.floor(totalSeconds / 3600)
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  const raw = h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
  return toPersianDigitsLocal(raw)
}
