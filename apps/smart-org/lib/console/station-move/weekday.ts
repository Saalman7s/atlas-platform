// lib/console/station-move/weekday.ts — SMO-M36 m5
// Persian weekday helpers for the schedule editor and auto-move tick.
// Day 0 = شنبه … Day 6 = جمعه (Asia/Tehran, solar calendar week).
//
// `Intl.DateTimeFormat` with `{weekday:'short'}` in en-US yields 3-letter
// English abbreviations ('Sat','Sun',…) — mapped here to 0-indexed ints
// matching the `StationSchedule.weekday` column.

/** Maps the `en-US` short weekday name to our 0=شنبه … 6=جمعه index. */
const EN_SHORT_TO_WEEKDAY: Record<string, number> = {
  Sat: 0, // شنبه
  Sun: 1, // یکشنبه
  Mon: 2, // دوشنبه
  Tue: 3, // سه‌شنبه
  Wed: 4, // چهارشنبه
  Thu: 5, // پنجشنبه
  Fri: 6, // جمعه
}

/**
 * Returns the Persian weekday index (0=شنبه … 6=جمعه) for `date` in
 * the Asia/Tehran timezone.  Defaults to `new Date()` when omitted.
 *
 * Uses `Intl.DateTimeFormat` — no external library, works in Node 18+
 * and every modern browser.
 */
export function tehranWeekday(date: Date = new Date()): number {
  const short = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    weekday: 'short',
  }).format(date)
  const idx = EN_SHORT_TO_WEEKDAY[short]
  if (idx === undefined) {
    // Fallback: should never happen with a valid Date on any V8/ICU build
    throw new Error(`tehranWeekday: unexpected short weekday "${short}"`)
  }
  return idx
}

/** Persian labels for weekday indices 0–6 (matches `StationSchedule.weekday`). */
export const WEEKDAY_LABELS_FA: readonly string[] = [
  'شنبه',      // 0
  'یکشنبه',    // 1
  'دوشنبه',    // 2
  'سه‌شنبه',   // 3
  'چهارشنبه',  // 4
  'پنجشنبه',   // 5
  'جمعه',      // 6
]
