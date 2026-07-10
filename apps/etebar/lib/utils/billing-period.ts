import { getJalaliYear, getJalaliMonth, toGregorian } from '@atlas/persian-date'

/**
 * دوره‌ی مالی: از ۱۰م هر ماه شمسی تا ۱۰م ماه بعد (چون مالی ۱۸م هر ماه لیست را می‌خواهد).
 * ملاک تعیین دوره، تاریخ ثبت فاکتور در سامانه است.
 */
export interface BillingPeriod {
  /** شناسه‌ی یکتای دوره — تاریخ میلادی شروع دوره به فرمت YYYY-MM-DD */
  key: string
  start: Date
  /** پایان دوره — exclusive (خود این تاریخ جزو دوره‌ی بعدی است) */
  end: Date
  /** برچسب فارسی برای نمایش، مثلاً «۱۰ فروردین تا ۱۰ اردیبهشت ۱۴۰۵» */
  label: string
}

const PERSIAN_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
]

function jalaliDayOfMonth(date: Date): number {
  const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', timeZone: 'Asia/Tehran' }).formatToParts(date)
  const persianToEnglish = (str: string) => {
    const persianDigits = '۰۱۲۳۴۵۶۷۸۹'
    return str.replace(/[۰-۹]/g, (d) => persianDigits.indexOf(d).toString())
  }
  return parseInt(persianToEnglish(parts.find((p) => p.type === 'day')?.value || '1'), 10)
}

/** ماه/سال شمسی + آفست ماه (مثبت یا منفی) را به تاریخ میلادی ۱۰م همان ماه تبدیل می‌کند */
function tenthOfJalaliMonth(jYear: number, jMonth: number, monthOffset: number): Date {
  let totalMonth = jMonth - 1 + monthOffset // صفر-پایه
  let year = jYear + Math.floor(totalMonth / 12)
  let month = (totalMonth % 12 + 12) % 12 + 1
  const g = toGregorian(year, month, 10)
  return new Date(g.year, g.month - 1, g.day)
}

/** دوره‌ی مالی متناظر با یک تاریخ مشخص را برمی‌گرداند */
export function getBillingPeriodForDate(date: Date): BillingPeriod {
  const jYear = getJalaliYear(date)
  const jMonth = getJalaliMonth(date)
  const day = jalaliDayOfMonth(date)

  // اگر روز >= ۱۰: دوره از ۱۰م همین ماه تا ۱۰م ماه بعد
  // اگر روز < ۱۰: دوره از ۱۰م ماه قبل تا ۱۰م همین ماه
  const startOffset = day >= 10 ? 0 : -1
  const start = tenthOfJalaliMonth(jYear, jMonth, startOffset)
  const end = tenthOfJalaliMonth(jYear, jMonth, startOffset + 1)

  const startJMonth = ((jMonth - 1 + startOffset) % 12 + 12) % 12
  const startJYear = jYear + Math.floor((jMonth - 1 + startOffset) / 12)
  const endJMonthIdx = ((jMonth - 1 + startOffset + 1) % 12 + 12) % 12

  const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`
  const label = `۱۰ ${PERSIAN_MONTH_NAMES[startJMonth]} تا ۱۰ ${PERSIAN_MONTH_NAMES[endJMonthIdx]} ${startJYear.toLocaleString('fa-IR', { useGrouping: false })}`

  return { key, start, end, label }
}

/** دوره‌ی مالی جاری (بر اساس امروز) */
export function getCurrentBillingPeriod(): BillingPeriod {
  return getBillingPeriodForDate(new Date())
}
