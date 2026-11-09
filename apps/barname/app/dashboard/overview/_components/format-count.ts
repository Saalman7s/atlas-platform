// New — the counterpart to `formatCurrency` (`@/lib/utils`, card 1) for plain counts.
//
// `apps/etebar/app/dashboard/overview/_components/*` all import `formatNumber` from
// `@/lib/utils/format`, which does not exist in this app and whose home (`lib/utils.ts`) is card
// ۱'s file, not this card's. So the counts go through `Intl.NumberFormat('fa-IR')` here instead —
// one module, imported by every component on this page, rather than a `toLocaleString('fa-IR')`
// repeated per call site where one of them would eventually be left in Latin digits.
//
// Server/client-neutral on purpose (no `'use client'`, no JSX): the chart imports it on the
// client and the page imports it on the server.
const COUNT_FORMAT = new Intl.NumberFormat('fa-IR')

export function formatCount(value: number): string {
  return COUNT_FORMAT.format(value)
}

/** Signed percentage for a month-over-month delta; `null` when the previous month was ۰ — a
 * change "from zero" has no percentage, and rendering `∞٪` or `۱۰۰٪` would both be inventions. */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return Math.round(((current - previous) / previous) * 100)
}
