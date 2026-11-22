import type { Calendar } from 'react-date-object'
import type DateObjectType from 'react-date-object'
import { isLeapJalaaliYear, j2d } from 'jalaali-js'

/**
 * Custom `react-date-object` calendar for the Jalali (Persian) calendar, backed entirely by
 * `jalaali-js` (Borkowski algorithm) instead of `react-date-object/calendars/persian`'s own
 * fractional-year leap approximation (`0.242362` + a hand-written exception table), which gets
 * Nowruz wrong by one day for 1309 and 1341→1342 (see `check-roundtrip.mjs` and ETB-M25-06).
 *
 * Shape mirrors `react-date-object/calendars/persian` exactly (see its `Calendar` type) — this is
 * the contract `DateObject` calls into, not a reimplementation of `DateObject` itself:
 *   - `getAllDays`/`epoch` together must produce the *same* `toJulianDay()` convention
 *     `react-date-object`'s own `gregorian` calendar uses, or cross-calendar `.convert()` and the
 *     generic `weekDay` getter (`(toJulianDay()+3)%7`) silently disagree. Measured empirically:
 *     this library's `toJulianDay()` is exactly `jalaali-js`'s Julian Day Number minus 1 (checked
 *     against `react-date-object/calendars/gregorian` for 1930-03-21, 1963-03-21, 2024-03-20 —
 *     `/home/saeed/.claude-redman/jobs/fa89259c/tmp/jcheck/cmp.js` and this card's own check).
 *   - `getMonthLengths`/`isLeap` must be correct for the *generic* day-overflow normalization
 *     `DateObject` runs after a cross-calendar guess (adding/subtracting whole months) — that part
 *     doesn't call `jalaali-js` directly, so it has to get leap-year truth from `isLeap` here.
 *   - `getDayOfYear` is the standard 6×31 + 5×30 + (29|30) cumulative formula; calendar-agnostic
 *     given correct month lengths, so it does not need `jalaali-js` at all.
 */

const EPOCH = j2d(1, 1, 1) - 2

export const persianJalaali: Calendar = {
  name: 'persian-jalaali',
  startYear: 1,
  yearLength: 365,
  epoch: EPOCH,
  century: 14,
  weekStartDayIndex: 0,

  getMonthLengths(isLeap: boolean): number[] {
    return [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, isLeap ? 30 : 29]
  },

  isLeap(year: number): boolean {
    return isLeapJalaaliYear(year)
  },

  getLeaps(year: number): number[] {
    if (year === 0) return []
    const direction = year > 0 ? 1 : -1
    const leaps: number[] = []
    for (let y = direction; year > 0 ? y <= year : y >= year; y += direction) {
      if (isLeapJalaaliYear(y)) leaps.push(y)
    }
    return leaps
  },

  getDayOfYear(date: DateObjectType): number {
    const index = date.month.index
    return (index <= 6 ? 31 * index : 186 + 30 * (index - 6)) + date.day
  },

  getAllDays(date: DateObjectType): number {
    return j2d(date.year, date.month.index + 1, date.day) - 1 - EPOCH
  },

  guessYear(daysSinceEpoch: number, currentYearSign: number): number {
    return Math.trunc((daysSinceEpoch + 0.5) / 365.2422) + (currentYearSign > 0 ? 1 : -1)
  },
}
