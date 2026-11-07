// فاز ۱۷ گام ۵ (سند بند ۶-۶): مرزهای فصل و ماه جلالی برای بستن دورهٔ مالی.
//
// 🔴 مرزها همیشه از `@atlas/persian-date` می‌آیند، هرگز از حساب روی تاریخ میلادی. سطح
// صادرشدهٔ آن پکیج همین سه تابع است: `getJalaliYear`, `getJalaliMonth`,
// `toGregorian(jYear, jMonth, jDay) => { year, month, day }` (ماه یک‌پایه، بدون Date).
// ما خودمان از آن سه عدد یک Date می‌سازیم و بعد از `startOfTehranDay`/`endOfTehranDay`
// (همان ایدیوم `lib/reports/date-range.ts`) رد می‌کنیم — تله‌ی افست +۰۳:۳۰ تهران را
// AGENTS.md ثبت کرده: یک تاریخ تقویمی هرگز از `toISOString()` رد نمی‌شود.
//
// اسفند ۲۹ یا ۳۰ روز است بسته به سال — هیچ‌جای این فایل عدد ۲۹ یا ۳۰ نوشته نشده.
// پایان یک ماه جلالی = یک روز تهرانی قبل از شروع ماه بعد (یا سال بعد برای اسفند)،
// یعنی خودِ `toGregorian` تعیین می‌کند چند روزه بوده — جدول روزشمار نه.
import { getJalaliMonth, getJalaliYear, toGregorian } from '@atlas/persian-date'
import { startOfTehranDay } from '@/lib/reports/date-range'

export interface JalaliQuarter {
  jalaliYear: number
  quarter: number // ۱..۴
}

export interface JalaliRange {
  startDate: Date
  endDate: Date
}

/** تعداد ماه‌های شمسی که هر فصل در خودش دارد — فروردین–خرداد · تیر–شهریور · مهر–آذر · دی–اسفند. */
const MONTHS_PER_QUARTER = 3

/**
 * آغاز روز تهرانی یک تاریخ شمسی (jYear/jMonth/jDay) — ساخته‌شده از سه عدد `toGregorian`،
 * نه از خروجی `.toDate()` آن تابع (که به تایم‌زون پردازهٔ فعلی حساس است، نه تهران).
 */
function tehranMidnightOfJalali(jYear: number, jMonth: number, jDay: number): Date {
  const g = toGregorian(jYear, jMonth, jDay)
  return startOfTehranDay(new Date(Date.UTC(g.year, g.month - 1, g.day)))
}

/** اولین ماه شمسی سال/فصلِ بعدی — برای فصل ۴ و ماه ۱۲ یعنی سال بعد. */
function nextJalaliMonth(jYear: number, jMonth: number): { jalaliYear: number; jalaliMonth: number } {
  return jMonth >= 12 ? { jalaliYear: jYear + 1, jalaliMonth: 1 } : { jalaliYear: jYear, jalaliMonth: jMonth + 1 }
}

/** فصل جلالی‌ای که یک تاریخ میلادی/UTC در آن می‌افتد — بر مبنای تایم‌زون تهران. */
export function jalaliQuarterOf(date: Date): JalaliQuarter {
  const jalaliYear = getJalaliYear(date)
  const jalaliMonth = getJalaliMonth(date)
  const quarter = Math.ceil(jalaliMonth / MONTHS_PER_QUARTER)
  return { jalaliYear, quarter }
}

/** بازهٔ [startDate, endDate] یک ماه شمسی — endDate شامل آخرین میلی‌ثانیهٔ آخرین روز است. */
export function jalaliMonthRange(jalaliYear: number, jalaliMonth: number): JalaliRange {
  const startDate = tehranMidnightOfJalali(jalaliYear, jalaliMonth, 1)
  const next = nextJalaliMonth(jalaliYear, jalaliMonth)
  const nextMonthStart = tehranMidnightOfJalali(next.jalaliYear, next.jalaliMonth, 1)
  // یک میلی‌ثانیه قبل از شروع ماه بعد = آخرین لحظهٔ آخرین روز این ماه، هر چند روزه بوده
  const endDate = new Date(nextMonthStart.getTime() - 1)
  return { startDate, endDate }
}

/** بازهٔ [startDate, endDate] یک فصل شمسی کامل — فرمول روی کل فصل اجرا می‌شود، نه سه ماه جدا (BRIEF ت۵). */
export function jalaliQuarterRange(jalaliYear: number, quarter: number): JalaliRange {
  const firstMonth = (quarter - 1) * MONTHS_PER_QUARTER + 1
  const lastMonth = firstMonth + MONTHS_PER_QUARTER - 1
  const startDate = tehranMidnightOfJalali(jalaliYear, firstMonth, 1)
  const next = nextJalaliMonth(jalaliYear, lastMonth)
  const nextQuarterStart = tehranMidnightOfJalali(next.jalaliYear, next.jalaliMonth, 1)
  const endDate = new Date(nextQuarterStart.getTime() - 1)
  return { startDate, endDate }
}
