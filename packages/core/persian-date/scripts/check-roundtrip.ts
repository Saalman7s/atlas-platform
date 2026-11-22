/**
 * بررسی سه‌طرفه‌ی تبدیل جلالی↔میلادی برای هر روز از ۱۳۰۰/۰۱/۰۱ تا پایان ۱۴۲۰/۱۲:
 *
 *   jalaali-js  ↔  Intl (ca-persian, منبع رسمی ICU)  ↔  کالندر سفارشی (DateObject + persianJalaali)
 *
 * به‌علاوه روز هفته (weekday) هر تاریخ با `Date.getUTCDay()` (زمین واقعیت، بدون هیچ تقویم
 * شمسی‌ای) مقایسه می‌شود. هر مغایرت در هر کدام از این مقایسه‌ها شکست است.
 *
 * اجرا (از ریشه‌ی مخزن؛ فایل TypeScript است چون کالندر سفارشی را مستقیم ایمپورت می‌کند —
 * tsx موقع resolve کردن .ts فقط وقتی entry خودش .ts/.mts باشد فعال می‌شود، نه از یک .mjs):
 *   node_modules/.bin/tsx packages/core/persian-date/scripts/check-roundtrip.ts
 *
 * برای اثبات اینکه این تست دندان دارد (نه فقط یک PASS همیشگی)، با کالندر قدیمی/باگ‌دار
 * `react-date-object/calendars/persian` هم قابل اجراست و باید شکست بخورد:
 *   node_modules/.bin/tsx packages/core/persian-date/scripts/check-roundtrip.ts --calendar=old
 *
 * خروجی قبل از ETB-M25-06 (کالندر قدیمی، اندازه‌گیری‌شده): ۱۴۶۶ خطا از ۴۴۱۹۵ روز — نوروز
 * ۱۳۰۹ و ۱۳۴۱→۱۳۴۲ یک روز دیر محاسبه می‌شود + weekday به همان نسبت کج می‌شود.
 * خروجی بعد از رفع با کالندر سفارشی: ۰ خطا روی ۴۴٬۱۹۵ روز بررسی‌شده.
 */

import { createRequire } from 'node:module'
import * as jalaaliJs from 'jalaali-js'
import { persianJalaali } from '../src/calendars/persian-jalaali.ts'

// react-multi-date-picker / react-date-object در node_modules ی etebar نصب‌اند
const require = createRequire(new URL('../../../../apps/etebar/package.json', import.meta.url))

const { DateObject } = require('react-multi-date-picker')
const persian_fa = require('react-date-object/locales/persian_fa')
const gregorian = require('react-date-object/calendars/gregorian')
const gregorian_en = require('react-date-object/locales/gregorian_en')
const oldPersian = require('react-date-object/calendars/persian')

const useOld = process.argv.includes('--calendar=old')
const calendarUnderTest = useOld ? oldPersian : persianJalaali
const calendarLabel = useOld ? 'react-date-object/calendars/persian (OLD, expected to FAIL)' : 'persianJalaali (jalaali-js-backed)'

/** تقویم جلالی طبق Intl/ICU برای یک تاریخ میلادی مشخص — در UTC و ظهر، تا هیچ مرز روزی رد نشود. */
function intlJalaliOf(gy: number, gm: number, gd: number) {
  const instant = new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0))
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    timeZone: 'UTC',
  }).formatToParts(instant)
  return {
    year: Number(parts.find((p) => p.type === 'year')?.value),
    month: Number(parts.find((p) => p.type === 'month')?.value),
    day: Number(parts.find((p) => p.type === 'day')?.value),
  }
}

/** روز هفته‌ی شمسی (۰=شنبه..۶=جمعه) طبق `Date.getUTCDay()` واقعی — زمین واقعیت، مستقل از هر تقویم. */
function groundTruthWeekdayIndex(gy: number, gm: number, gd: number) {
  const instant = new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0))
  return (instant.getUTCDay() + 1) % 7
}

let total = 0
let bugs = 0
const samples: string[] = []

function fail(message: string) {
  bugs++
  if (samples.length < 8) samples.push(message)
}

for (let year = 1300; year <= 1420; year++) {
  for (let month = 1; month <= 12; month++) {
    const days = jalaaliJs.jalaaliMonthLength(year, month)
    for (let day = 1; day <= days; day++) {
      total++
      const picked = `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`

      // ۱) jalaali-js خودش
      const { gy, gm, gd } = jalaaliJs.toGregorian(year, month, day)

      // ۲) Intl/ICU باید با jalaali-js یکی باشد
      const viaIntl = intlJalaliOf(gy, gm, gd)
      if (viaIntl.year !== year || viaIntl.month !== month || viaIntl.day !== day) {
        fail(`INTL MISMATCH  picked=${picked}  gregorian=${gy}-${gm}-${gd}  intl=${viaIntl.year}/${viaIntl.month}/${viaIntl.day}`)
      }

      // ۳) کالندر سفارشی (یا قدیمی، در حالت --calendar=old) — جلالی → میلادی
      const dIn = new DateObject({ year, month, day, calendar: calendarUnderTest, locale: persian_fa })
      const weekdayIndex = dIn.weekDay.index // قبل از هر convert() — چون convert() جهش‌پذیر است
      const gFromCustom = dIn.convert(gregorian, gregorian_en) // dIn از این پس میلادی است (mutate)
      const customG = { year: gFromCustom.year, month: gFromCustom.month.number, day: gFromCustom.day }
      if (customG.year !== gy || customG.month !== gm || customG.day !== gd) {
        fail(`CALENDAR→GREGORIAN MISMATCH  picked=${picked}  jalaali-js=${gy}-${gm}-${gd}  calendar=${customG.year}-${customG.month}-${customG.day}`)
      }

      // ۴) میلادی → کالندر سفارشی (رفت‌وبرگشت کامل)
      const backToJalali = gFromCustom.convert(calendarUnderTest, persian_fa)
      const roundTrip = { year: backToJalali.year, month: backToJalali.month.number, day: backToJalali.day }
      if (roundTrip.year !== year || roundTrip.month !== month || roundTrip.day !== day) {
        fail(`ROUND-TRIP MISMATCH  picked=${picked}  back=${roundTrip.year}/${roundTrip.month}/${roundTrip.day}`)
      }

      // ۵) روز هفته — زمین واقعیت در برابر کالندر زیر آزمایش
      const expectedWeekday = groundTruthWeekdayIndex(gy, gm, gd)
      if (weekdayIndex !== expectedWeekday) {
        fail(`WEEKDAY MISMATCH  picked=${picked}  gregorian=${gy}-${gm}-${gd}  expected=${expectedWeekday}  got=${weekdayIndex}`)
      }
    }
  }
}

console.log(`calendar under test: ${calendarLabel}`)
if (bugs === 0) {
  console.log(`PASS — ${total} dates checked (jalaali-js ↔ Intl ↔ custom calendar + weekday), 0 mismatches`)
} else {
  console.error(`FAIL — ${bugs} / ${total} mismatches`)
  for (const s of samples) console.error('  ' + s)
  if (samples.length < bugs) console.error(`  ... and ${bugs - samples.length} more`)
  process.exit(1)
}
