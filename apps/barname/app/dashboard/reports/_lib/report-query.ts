// New (shared URL/query parsing for the two reports under this card, kept out of each page file
// so the page and the export route — `app/api/reports/[key]/export/route.ts`, which must answer
// to the exact same filters — read the exact same parser instead of two hand-written copies that
// can drift).
//
// Source of the day-picker contract: `app/dashboard/waybills/_lib/waybill-query.ts` (card 8) —
// `JalaliDatePicker` emits Gregorian `YYYY-MM-DD` (the Tehran-local day the user saw), not a
// Jalali string.
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'

export interface ReportFilters {
  /** Gregorian `YYYY-MM-DD`, as `JalaliDatePicker` emits — or `''` for "no lower/upper bound". */
  from: string
  to: string
  /** `City.id`, or `''` for "every city". */
  cityId: string
}

export type RawSearchParams = Record<string, string | string[] | undefined>

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function one(raw: RawSearchParams, key: string): string {
  const value = raw[key]
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? ''
}

/** Reads the report's filter state off the URL (or `URLSearchParams`, which has the same `.get`
 * shape the export route reads from). An invalid `from`/`to` is dropped rather than passed to
 * Prisma — a hand-edited URL cannot crash the aggregate query. */
export function parseReportFilters(raw: RawSearchParams): ReportFilters {
  const from = one(raw, 'from')
  const to = one(raw, 'to')
  return {
    from: ISO_DATE.test(from) ? from : '',
    to: ISO_DATE.test(to) ? to : '',
    cityId: one(raw, 'city'),
  }
}

/** 🔴 ت۸/card 7's `monthKeyOf`: never derive a Jalali year-month by slicing a UTC ISO date string,
 * and never read the Gregorian calendar month straight off a `Date` — Tehran's +۰۳:۳۰ offset moves
 * the last ~۳.۵ hours of a Jalali day into the previous Gregorian-sliced month. Midday keeps this
 * conversion clear of both the start- and end-of-day edges of that offset, which a naive midnight
 * parse would not be.
 *
 * This produces the same `YYYY-MM` shape `Waybill.monthKey` is stored in (card 7), so a filter of
 * "from ۱۴۰۵/۰۱/۰۱" lines up with exactly the rows that field already groups — the report never
 * recomputes a month from `issuedAt` either, it only turns the *picker's* day into a bound on the
 * stored field. */
function monthKeyOfIsoDay(iso: string): string {
  const date = new Date(`${iso}T12:00:00+03:30`)
  return `${getJalaliYear(date)}-${String(getJalaliMonth(date)).padStart(2, '0')}`
}

/** `Waybill.monthKey` bounds for a Prisma `where` — safe to compare as plain strings because the
 * shape is always zero-padded `YYYY-MM`, so lexicographic order and calendar order agree. */
export function monthKeyRange(filters: ReportFilters): { gte?: string; lte?: string } {
  const range: { gte?: string; lte?: string } = {}
  if (filters.from) range.gte = monthKeyOfIsoDay(filters.from)
  if (filters.to) range.lte = monthKeyOfIsoDay(filters.to)
  return range
}

/**
 * `ListToolbar`'s search box (`_components/report-filters.tsx`) has no server-side meaning for an
 * aggregate report — there is no per-waybill text to search. Rather than ship it as dead UI, both
 * report pages filter their already-aggregated (and already small — one row per city per month)
 * rows by city name client-side-equivalent, in the server component, after the Prisma query. Plain
 * substring match is enough here: city names are a short, operator-entered list, not free text
 * typed by a customer, so the Arabic/Persian-digit folding `app/dashboard/waybills` needs for
 * phone numbers and waybill numbers does not apply.
 */
export function matchesCityName(search: string, cityName: string): boolean {
  if (!search) return true
  return cityName.toLowerCase().includes(search.trim().toLowerCase())
}

/** Builds the `?format=xlsx&from=…&to=…&city=…` query string for the "خروجی اکسل" link — the
 * param names here (`from`/`to`/`city`) must stay the same ones `parseReportFilters` reads, on
 * both the page's own URL and the export route, or a filtered screen would silently export the
 * unfiltered whole table. */
export function exportQueryString(filters: ReportFilters): string {
  const params = new URLSearchParams({ format: 'xlsx' })
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  if (filters.cityId) params.set('city', filters.cityId)
  return params.toString()
}
