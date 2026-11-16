/**
 * بررسی دور کامل (round-trip) تبدیل تاریخ جلالی:
 *   کاربر روز X را انتخاب می‌کند → picker تبدیل به ISO می‌کند → toJalaliBirthDate ISO را
 *   به جلالی برمی‌گرداند → باید دقیقاً همان X باشد.
 *
 * اجرا (از ریشه‌ی مخزن):
 *   node packages/core/persian-date/scripts/check-roundtrip.mjs
 *
 * خروجی اشتباه قبل از رفع اشکال: ۷۳۲ خطا در سال‌های ۱۳۰۹ و ۱۳۴۲
 * خروجی درست بعد از رفع: ۰ خطا
 */

import { createRequire } from 'node:module'

// react-multi-date-picker در node_modules etebar نصب است
const require = createRequire(import.meta.url)
const ETEBAR_MODULES = new URL(
  '../../../../apps/etebar/node_modules/',
  import.meta.url,
).pathname

function req(id) {
  return require(ETEBAR_MODULES + id)
}

const { DateObject } = req('react-multi-date-picker')
const persian = req('react-date-object/calendars/persian')
const persian_fa = req('react-date-object/locales/persian_fa')
const gregorian = req('react-date-object/calendars/gregorian')
const gregorian_en = req('react-date-object/locales/gregorian_en')

/** Intl source-of-truth — همان چیزی که toJalaliBirthDate استفاده می‌کند */
const TEHRAN_FMT = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Tehran',
})

/** نسخه‌ی JS از intlVerifiedIso که در picker تعریف شده */
function intlVerifiedIso(jYear, jMonth, jDay, rdoIso) {
  const target = `${jYear}/${String(jMonth).padStart(2, '0')}/${String(jDay).padStart(2, '0')}`
  const rdoDate = new Date(rdoIso + 'T12:00:00Z')
  if (TEHRAN_FMT.format(rdoDate) === target) return rdoIso
  const earlier = new Date(rdoDate.getTime() - 86_400_000)
  const earlierIso = earlier.toISOString().slice(0, 10)
  if (TEHRAN_FMT.format(new Date(earlierIso + 'T12:00:00Z')) === target) return earlierIso
  return rdoIso
}

/** تعداد روزهای ماه شمسی — الگوریتم ۳۳ساله */
const LEAP_REM = new Set([1, 5, 9, 13, 17, 22, 26, 30])
function isLeap(y) { return LEAP_REM.has(((y % 33) + 33) % 33) }
function monthLen(y, m) {
  if (m <= 6) return 31
  if (m <= 11) return 30
  return isLeap(y) ? 30 : 29
}

let total = 0
let bugs = 0

for (let year = 1300; year <= 1420; year++) {
  for (let month = 1; month <= 12; month++) {
    const days = monthLen(year, month)
    for (let day = 1; day <= days; day++) {
      total++
      const dt = new DateObject({ year, month, day, calendar: persian, locale: persian_fa })
      const rdoIso = dt.convert(gregorian, gregorian_en).format('YYYY-MM-DD')
      const iso = intlVerifiedIso(year, month, day, rdoIso)

      // شبیه‌سازی toJalaliBirthDate: new Date(iso) → Intl
      const back = TEHRAN_FMT.format(new Date(iso + 'T00:00:00Z'))
      const expected = `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`

      if (back !== expected) {
        bugs++
        if (bugs <= 5) {
          console.error(`BUG  picked=${expected}  iso=${iso}  back=${back}`)
        }
      }
    }
  }
}

if (bugs === 0) {
  console.log(`PASS — ${total} dates checked, 0 round-trip failures`)
} else {
  console.error(`FAIL — ${bugs} / ${total} round-trip failures`)
  process.exit(1)
}
