import { addJalaliMonths, getJalaliDay, getJalaliMonth, getJalaliYear, jalaliMonthName, toGregorian, type JalaliYearMonth } from '@atlas/persian-date'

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

/** یک جفت سال/ماه شمسی را به تاریخ میلادی ۱۰م همان ماه تبدیل می‌کند */
function tenthOfJalaliMonth({ year, month }: JalaliYearMonth): Date {
  const g = toGregorian(year, month, 10)
  return new Date(g.year, g.month - 1, g.day)
}

/** دوره‌ی مالی متناظر با یک تاریخ مشخص را برمی‌گرداند */
export function getBillingPeriodForDate(date: Date): BillingPeriod {
  const jYear = getJalaliYear(date)
  const jMonth = getJalaliMonth(date)
  const day = getJalaliDay(date)

  // اگر روز >= ۱۰: دوره از ۱۰م همین ماه تا ۱۰م ماه بعد
  // اگر روز < ۱۰: دوره از ۱۰م ماه قبل تا ۱۰م همین ماه
  const startOffset = day >= 10 ? 0 : -1
  const startYM = addJalaliMonths({ year: jYear, month: jMonth }, startOffset)
  const endYM = addJalaliMonths({ year: jYear, month: jMonth }, startOffset + 1)
  const start = tenthOfJalaliMonth(startYM)
  const end = tenthOfJalaliMonth(endYM)

  const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`
  const label = `۱۰ ${jalaliMonthName(startYM.month)} تا ۱۰ ${jalaliMonthName(endYM.month)} ${startYM.year.toLocaleString('fa-IR', { useGrouping: false })}`

  return { key, start, end, label }
}

/** دوره‌ی مالی جاری (بر اساس امروز) */
export function getCurrentBillingPeriod(): BillingPeriod {
  return getBillingPeriodForDate(new Date())
}
