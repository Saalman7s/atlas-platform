// Number and currency formatting for fa-IR display — Rial amounts and plain counts.
//
// `formatRial`:          the platform currency (ت۸ — Rial is the unit of account for all apps).
// `formatPersianNumber`: plain counts — a separate export so callers that only need counts do
//                        not carry the word "ریال". Both use `Intl.NumberFormat('fa-IR')` which
//                        renders Persian digits and thousands separators without a build-time
//                        dependency on a locale dataset.
//
// `percentChange`: signed month-over-month delta. `null` when the previous period was 0, because
//                  a change "from zero" has no meaningful percentage; rendering `∞٪` or `۱۰۰٪`
//                  would both be inventions.
//
// Server/client-neutral on purpose (no 'use client', no JSX): usable in Server Components,
// API routes, and client components equally.

const RIAL_FORMAT = new Intl.NumberFormat('fa-IR')
const COUNT_FORMAT = new Intl.NumberFormat('fa-IR')

/** Formats `amount` with Persian digit grouping and appends " ریال". */
export function formatRial(amount: number): string {
  return RIAL_FORMAT.format(amount) + ' ریال'
}

/** Formats a plain count with Persian digits and thousands separators, no unit suffix. */
export function formatPersianNumber(value: number): string {
  return COUNT_FORMAT.format(value)
}

/**
 * Signed percentage for a period-over-period delta; `null` when `previous` is `0`.
 * A change "from zero" has no meaningful percentage — rendering `∞٪` or `۱۰۰٪` would be an
 * invention, so callers receive `null` and decide how to display the absence.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return Math.round(((current - previous) / previous) * 100)
}
