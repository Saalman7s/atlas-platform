import { toLatinDigits } from './to-latin-digits'

const JALALI_TEHRAN_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: 'Asia/Tehran',
})

/**
 * سال شمسی کبیسه است؟ الگوریتم دقیق تقویم جلالی (jalCal) وابستگی سنگین می‌خواهد؛ به‌جایش
 * از تقریب شناخته‌شدهٔ چرخهٔ ۳۳ساله استفاده می‌شود (۸ سال کبیسه با فاصلهٔ ۴، به‌جز یک جهش
 * ۵ساله در هر چرخه) — با سال‌های کبیسهٔ واقعی معاصر (…۱۳۹۵، ۱۳۹۹، ۱۴۰۳…) یکی است و برای
 * بازهٔ تاریخ تولد پرسنل (چند دهه‌ی اخیر) کافی است.
 */
function isLeapJalaliYear(year: number): boolean {
  const LEAP_REMAINDERS = new Set([1, 5, 9, 13, 17, 22, 26, 30])
  return LEAP_REMAINDERS.has(((year % 33) + 33) % 33)
}

function jalaliMonthLength(year: number, month: number): number {
  if (month <= 6) return 31
  if (month <= 11) return 30
  return isLeapJalaliYear(year) ? 30 : 29
}

export function isValidJalaliDate(value: string): boolean {
  const normalized = toLatinDigits(value).trim()
  const match = /^(\d{4})\/(\d{2})\/(\d{2})$/.exec(normalized)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12) return false
  if (day < 1) return false
  return day <= jalaliMonthLength(year, month)
}

/**
 * `Date` → رشتهٔ جلالی `YYYY/MM/DD` با ارقام لاتین (نیمهٔ‌شب Asia/Tehran)؛ رشته → نرمال‌سازی ارقام و
 * صفر ماه/روز تک‌رقمی (`1370/1/5` → `1370/01/05`). خروجی snapshot احراز هویت با همین مقایسه می‌شود،
 * پس هر دو شکل ورودی باید به یک رشته برسند؛ رشتهٔ ناهم‌شکل بدون تغییر ساختار برمی‌گردد.
 */
export function toJalaliBirthDate(date: string | Date): string {
  if (typeof date !== 'string') return JALALI_TEHRAN_FORMATTER.format(date)

  const normalized = toLatinDigits(date).trim()
  const match = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(normalized)
  if (!match) return normalized
  return `${match[1]}/${match[2].padStart(2, '0')}/${match[3].padStart(2, '0')}`
}
