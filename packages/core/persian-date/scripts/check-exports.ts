/**
 * بررسی اکسپورت‌های تازه‌ی `@atlas/persian-date` (ETB-M25-07/08) در برابر Intl/ICU:
 *   isLeapJalaliYear, jalaliMonthLength, getJalaliDay, addJalaliMonths, jalaliMonthsBetween,
 *   jalaliMonthName — روی هر سال ۱۳۰۰ تا ۱۴۲۰ (همان بازه‌ی check-roundtrip.ts).
 *
 * اجرا (از ریشه‌ی مخزن):
 *   node_modules/.bin/tsx packages/core/persian-date/scripts/check-exports.ts
 */
import {
  isLeapJalaliYear,
  jalaliMonthLength,
  getJalaliDay,
  addJalaliMonths,
  jalaliMonthsBetween,
  jalaliMonthName,
  toGregorian,
} from '../src/index.ts'

let total = 0
let bugs = 0
const samples: string[] = []
function fail(message: string) {
  bugs++
  if (samples.length < 10) samples.push(message)
}

/** Intl/ICU month length: last valid day before the calendar rolls into month+1. */
function intlMonthLength(jy: number, jm: number): number {
  for (let day = 31; day >= 28; day--) {
    const g = toGregorian(jy, jm, day)
    const instant = new Date(Date.UTC(g.year, g.month - 1, g.day, 12, 0, 0))
    const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' }).formatToParts(instant)
    const y = Number(parts.find((p) => p.type === 'year')?.value)
    const m = Number(parts.find((p) => p.type === 'month')?.value)
    const d = Number(parts.find((p) => p.type === 'day')?.value)
    if (y === jy && m === jm && d === day) return day
  }
  throw new Error(`could not determine Intl month length for ${jy}/${jm}`)
}

/**
 * Real Asia/Tehran UTC offset (minutes) at a given Gregorian calendar date, local midnight —
 * NOT a hardcoded +03:30: Iran's offset was +03:25:44 (LMT) before the 1946 standardization and
 * +04:30 during the DST era (1357-1400ish); only since 1401 has it been a fixed +03:30 (ETB-M25).
 * A hardcoded +03:30 used for this lookup silently mis-constructs the instant for any date
 * outside that fixed-offset window and produces a false getJalaliDay mismatch (caught while
 * writing this check against year 1300 — not a bug in getJalaliDay itself).
 */
function tehranOffsetMillis(gy: number, gm: number, gd: number): number {
  const approxUtcNoon = new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0))
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', timeZoneName: 'longOffset' }).formatToParts(approxUtcNoon)
  const offsetStr = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT+03:30'
  const m = /GMT([+-])(\d{1,2}):(\d{2})(?::(\d{2}))?/.exec(offsetStr)
  if (!m) return 210 * 60_000
  const sign = m[1] === '-' ? -1 : 1
  const h = Number(m[2])
  const mi = Number(m[3])
  const se = Number(m[4] ?? 0)
  return sign * ((h * 3600 + mi * 60 + se) * 1000)
}

/** Intl/ICU long month name, read off day 1 of that Jalali month. */
function intlMonthName(jy: number, jm: number): string {
  const g = toGregorian(jy, jm, 1)
  const instant = new Date(Date.UTC(g.year, g.month - 1, g.day, 12, 0, 0))
  const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month: 'long', timeZone: 'UTC' }).formatToParts(instant)
  return parts.find((p) => p.type === 'month')?.value ?? ''
}

for (let year = 1300; year <= 1420; year++) {
  // isLeapJalaliYear / jalaliMonthLength <-> Intl month-length-of-Esfand (29 non-leap, 30 leap)
  total++
  const esfandLen = jalaliMonthLength(year, 12)
  const intlEsfandLen = intlMonthLength(year, 12)
  if (esfandLen !== intlEsfandLen) fail(`jalaliMonthLength(${year},12)=${esfandLen} intl=${intlEsfandLen}`)

  total++
  const leap = isLeapJalaliYear(year)
  if (leap !== (intlEsfandLen === 30)) fail(`isLeapJalaliYear(${year})=${leap} but Intl Esfand length=${intlEsfandLen}`)

  for (let month = 1; month <= 12; month++) {
    total++
    const len = jalaliMonthLength(year, month)
    const intlLen = intlMonthLength(year, month)
    if (len !== intlLen) fail(`jalaliMonthLength(${year},${month})=${len} intl=${intlLen}`)

    total++
    const name = jalaliMonthName(month)
    const intlName = intlMonthName(year, month)
    if (name !== intlName) fail(`jalaliMonthName(${month})="${name}" intl(${year})="${intlName}"`)

    // getJalaliDay: Tehran local NOON of day 1 must read back as day 1. Noon, not midnight: Iran's
    // historical DST transitions land at local midnight, so "local midnight" is a nonexistent
    // instant on the one day each spring the clock jumps — not a getJalaliDay bug, just not a
    // real moment to construct. Noon is never inside a spring-forward gap or a fall-back repeat.
    total++
    const g = toGregorian(year, month, 1)
    const offsetMs = tehranOffsetMillis(g.year, g.month, g.day)
    const noonTehran = new Date(Date.UTC(g.year, g.month - 1, g.day, 12, 0, 0) - offsetMs)
    const day = getJalaliDay(noonTehran)
    if (day !== 1) fail(`getJalaliDay(noon of day1 of ${year}/${month})=${day}`)

    // addJalaliMonths / jalaliMonthsBetween: round-trip and sign for several offsets.
    for (const offset of [-25, -12, -1, 0, 1, 12, 25]) {
      total++
      const shifted = addJalaliMonths({ year, month }, offset)
      const back = jalaliMonthsBetween({ year, month }, shifted)
      if (back !== offset) fail(`addJalaliMonths(${year}/${month}, ${offset}) -> ${shifted.year}/${shifted.month}, jalaliMonthsBetween back = ${back}`)
      if (shifted.month < 1 || shifted.month > 12) fail(`addJalaliMonths(${year}/${month}, ${offset}) month out of range: ${shifted.month}`)
    }
  }
}

console.log(`checked exports: isLeapJalaliYear, jalaliMonthLength, getJalaliDay, addJalaliMonths, jalaliMonthsBetween, jalaliMonthName`)
if (bugs === 0) {
  console.log(`PASS — ${total} checks, 0 mismatches (years 1300-1420, vs Intl/ICU ca-persian)`)
} else {
  console.error(`FAIL — ${bugs} / ${total} mismatches`)
  for (const s of samples) console.error('  ' + s)
  if (samples.length < bugs) console.error(`  ... and ${bugs - samples.length} more`)
  process.exit(1)
}
