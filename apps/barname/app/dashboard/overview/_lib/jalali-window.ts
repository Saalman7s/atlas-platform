// New — the three time windows this dashboard needs, in one place: "today in Tehran", the
// current `Waybill.monthKey`, and the last N `monthKey`s.
//
// 🔴 Why this file exists at all instead of inline date math in the page: every number on this
// dashboard is either a Tehran-local *day* or a Jalali *month*, and both have a known-wrong
// shortcut that typechecks. Slicing the first ten characters off a UTC ISO string is the wrong
// day for the last ۳:۳۰ of every Tehran day (UTC is already tomorrow), and `issuedAt.getMonth()`
// is the Gregorian
// month, which crosses a Jalali month boundary mid-month. `Waybill.monthKey` (schema line 161,
// written by `app/api/waybills/route.ts:33 monthKeyOf`) is the only Jalali month this app stores,
// so every month figure here groups on that stored field and never recomputes one from a date.
//
// Day boundaries follow `app/dashboard/waybills/_lib/waybill-query.ts` (card 8): a fixed
// `+03:30`, because Iran abolished DST in ۱۴۰۱ — there is no second offset to switch to.
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'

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

/** Persian digits for display only — never for a value that goes back into a query. */
export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function persianToLatinNumber(formatted: string): number {
  return Number(formatted.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))))
}

/**
 * Gregorian `YYYY-MM-DD` of the day it currently is **in Tehran** — the shape
 * `app/dashboard/waybills` expects in its `?from=`/`?to=` filters, so a KPI card can link to the
 * exact rows it counted. `en-CA` is used purely because its `Intl` short date format *is*
 * `YYYY-MM-DD`; nothing Canadian is implied and no locale data beyond the calendar is read.
 */
export function tehranDayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TEHRAN_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** First instant of that Tehran day, as a UTC `Date` — `issuedAt`/`deliveredAt` are stored UTC (ت۸). */
export function tehranDayStart(iso: string): Date {
  return new Date(`${iso}T00:00:00${TEHRAN_OFFSET}`)
}

/** Last instant of that Tehran day. `lte` on this, never `lt` on the next day's `00:00`. */
export function tehranDayEnd(iso: string): Date {
  return new Date(`${iso}T23:59:59.999${TEHRAN_OFFSET}`)
}

/** `Waybill.monthKey` for a moment in time — identical derivation to card 7's `monthKeyOf`. */
export function monthKeyOf(date: Date = new Date()): string {
  return `${getJalaliYear(date)}-${String(getJalaliMonth(date)).padStart(2, '0')}`
}

/**
 * The last `count` `monthKey`s, oldest first, ending with the current month. Pure integer
 * arithmetic on the Jalali year/month pair — no date conversion, so there is no window in which a
 * leap-year or offset edge can drop or duplicate a month.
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

/** The `monthKey` immediately before `key` — for the "نسبت به ماه قبل" delta on the money card. */
export function previousMonthKey(key: string): string {
  const [year, month] = key.split('-').map(Number)
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`
}

/** `۱۴۰۵-۰۸` → `آبان ۱۴۰۵`. Reads the stored key; never recomputes a month from a date. */
export function formatMonthKey(key: string): string {
  const [year, month] = key.split('-').map(Number)
  const name = JALALI_MONTH_NAMES[month - 1] ?? key
  return `${name} ${toPersianDigits(year)}`
}

/** Just the month name, for a chart x-axis where the year is in the tooltip. */
export function monthKeyShortLabel(key: string): string {
  const month = Number(key.split('-')[1])
  return JALALI_MONTH_NAMES[month - 1] ?? key
}

/**
 * Gregorian `YYYY-MM-DD` of day ۱ of the **current Jalali month**, for the `?from=` of the
 * "this month" KPI link.
 *
 * Derived by stepping back `dayOfMonth - 1` days from Tehran midnight today rather than by a
 * Jalali→Gregorian conversion: the day-of-month comes straight from `Intl`'s own Persian
 * calendar, so there is no second calendar implementation here that could disagree with the
 * `getJalaliYear`/`getJalaliMonth` used everywhere else in this app. Stepping from a `00:00+03:30`
 * instant in whole days cannot drift, there being no DST in Iran.
 */
export function jalaliMonthStartIso(now: Date = new Date()): string {
  const dayOfMonth = persianToLatinNumber(
    now.toLocaleDateString('fa-IR', { day: 'numeric', timeZone: TEHRAN_TZ }),
  )
  const todayStart = tehranDayStart(tehranDayIso(now))
  const monthStart = new Date(todayStart.getTime() - (dayOfMonth - 1) * 86_400_000)
  return tehranDayIso(monthStart)
}
