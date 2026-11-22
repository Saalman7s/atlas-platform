// Time-window utilities for Tehran-local days and Jalali months.
//
// 🔴 Why this file exists at all instead of inline date math at the call site: every number
// that relates to a date in an Iranian-context app is either a Tehran-local *day* or a Jalali
// *month*, and both have a known-wrong shortcut that typechecks without error:
//
//   • Slicing the first ten characters off a UTC ISO string gives the wrong local day for the
//     last 3h 30m of every Tehran day (UTC is already tomorrow).
//   • `date.getMonth()` is the Gregorian month, which crosses a Jalali month boundary
//     mid-month — grouping by this produces month buckets that mix two Jalali months.
//
// Day boundaries use a fixed `+03:30` because Iran abolished DST in 1401 — there is
// no second offset to switch to, so the offset never varies.
//
// `en-CA` locale is used purely because its `Intl` short date format *is* `YYYY-MM-DD`;
// nothing Canadian is implied and no locale data beyond the calendar is read.
import { getJalaliMonth, getJalaliYear } from './format'

const TEHRAN_TZ = 'Asia/Tehran'
const TEHRAN_OFFSET = '+03:30'

const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const

function persianToLatinNumber(formatted: string): number {
  return Number(formatted.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))))
}

/**
 * Gregorian `YYYY-MM-DD` of the day it currently is **in Tehran** — the shape many filters
 * expect in `?from=`/`?to=` query params. `en-CA` is used purely because its `Intl` short
 * date format *is* `YYYY-MM-DD`; nothing Canadian is implied.
 */
export function tehranDayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TEHRAN_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** First instant of that Tehran day, as a UTC `Date` — timestamps stored in UTC. */
export function tehranDayStart(iso: string): Date {
  return new Date(`${iso}T00:00:00${TEHRAN_OFFSET}`)
}

/** Last instant of that Tehran day. Use `lte` on this, never `lt` on the next day's `00:00`. */
export function tehranDayEnd(iso: string): Date {
  return new Date(`${iso}T23:59:59.999${TEHRAN_OFFSET}`)
}

/** `monthKey` (`YYYY-MM` in Jalali) for a moment in time. */
export function monthKeyOf(date: Date = new Date()): string {
  return `${getJalaliYear(date)}-${String(getJalaliMonth(date)).padStart(2, '0')}`
}

/**
 * The last `count` `monthKey`s, oldest first, ending with the current month. Pure integer
 * arithmetic on the Jalali year/month pair — no date conversion, so there is no window in which
 * a leap-year or offset edge can drop or duplicate a month.
 */
export function recentMonthKeys(count: number, now: Date = new Date()): string[] {
  let year = getJalaliYear(now)
  let month = getJalaliMonth(now)
  const keys: string[] = []
  for (let i = 0; i < count; i += 1) {
    keys.unshift(`${year}-${String(month).padStart(2, '0')}`)
    month -= 1
    if (month === 0) {
      month = 12
      year -= 1
    }
  }
  return keys
}

/** The `monthKey` immediately before `key` — for period-over-period deltas. */
export function previousMonthKey(key: string): string {
  const [year, month] = key.split('-').map(Number)
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`
}

/** A Jalali year/month pair, e.g. `{ year: 1403, month: 7 }` (`month` is 1-12). */
export interface JalaliYearMonth {
  year: number
  month: number
}

/**
 * `{ year, month }` shifted by `offset` Jalali months, positive or negative — e.g. offset `-1`
 * from Farvardin gives the previous year's Esfand. Pure integer arithmetic on the (year, month)
 * pair, with no date conversion, so there is no leap-year or epoch edge this can get wrong.
 * This is the one place platform code should do "N months from a Jalali month" math — every
 * hand-rolled copy of it (zero-based month juggling, `% 12` wraparound) is a chance to get the
 * sign or the carry wrong (ETB-M25-06).
 */
export function addJalaliMonths({ year, month }: JalaliYearMonth, offset: number): JalaliYearMonth {
  const zeroBased = month - 1 + offset
  return {
    year: year + Math.floor(zeroBased / 12),
    month: (((zeroBased % 12) + 12) % 12) + 1,
  }
}

/** Number of Jalali months from `from` to `to` — positive when `to` is the later month. */
export function jalaliMonthsBetween(from: JalaliYearMonth, to: JalaliYearMonth): number {
  return (to.year - from.year) * 12 + (to.month - from.month)
}

/** Month name for a 1-based Jalali month number (`7` → `"مهر"`); unknown input returns `''`. */
export function jalaliMonthName(month: number): string {
  return JALALI_MONTH_NAMES[month - 1] ?? ''
}

/**
 * `1405-08` → `آبان ۱۴۰۵`. Reads the stored key; never recomputes a month from a date.
 *
 * 🔴 `useGrouping: false` is required: without it `Intl.NumberFormat('fa-IR')` formats 1405 as
 * `۱٬۴۰۵` (thousands separator on a year), which is wrong. `toPersianDigits` from
 * `@atlas/persian-text` is intentionally NOT used here — `@atlas/persian-date` is consumed by
 * every app on the platform, and not all of them have `@atlas/persian-text` in
 * `transpilePackages`; adding that dependency would risk build failures in those apps.
 */
export function formatMonthKey(key: string): string {
  const [year, month] = key.split('-').map(Number)
  const name = JALALI_MONTH_NAMES[month - 1] ?? key
  const persianYear = new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(year)
  return `${name} ${persianYear}`
}

/** Just the month name, for a chart x-axis where the year is in the tooltip. */
export function monthKeyShortLabel(key: string): string {
  const month = Number(key.split('-')[1])
  return JALALI_MONTH_NAMES[month - 1] ?? key
}

/**
 * Gregorian `YYYY-MM-DD` of day 1 of the **current Jalali month**.
 *
 * Derived by stepping back `dayOfMonth - 1` days from Tehran midnight today rather than by a
 * Jalali→Gregorian conversion: the day-of-month comes straight from `Intl`'s own Persian
 * calendar, so there is no second calendar implementation here that could disagree with the
 * `getJalaliYear`/`getJalaliMonth` used everywhere else. Stepping from a `00:00+03:30` instant
 * in whole days cannot drift, there being no DST in Iran.
 */
export function jalaliMonthStartIso(now: Date = new Date()): string {
  const dayOfMonth = persianToLatinNumber(
    now.toLocaleDateString('fa-IR', { day: 'numeric', timeZone: TEHRAN_TZ }),
  )
  const todayStart = tehranDayStart(tehranDayIso(now))
  const monthStart = new Date(todayStart.getTime() - (dayOfMonth - 1) * 86_400_000)
  return tehranDayIso(monthStart)
}
