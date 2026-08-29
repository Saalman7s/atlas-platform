// فاز ۹ (docs/bazaar/features/dashboard-and-reports.md بند ۲): تلهٔ تایم‌زون ایران.
// createdAt/confirmedAt در دیتابیس UTC است؛ ایران UTC+3:30 است و از ۱۴۰۱ بدون تغییر
// ساعت تابستانی — پس افست ثابت است و نیازی به کتابخانهٔ تایم‌زون نیست.
export const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000

export function startOfTehranDay(d: Date): Date {
  const shifted = new Date(d.getTime() + TEHRAN_OFFSET_MS)
  shifted.setUTCHours(0, 0, 0, 0)
  return new Date(shifted.getTime() - TEHRAN_OFFSET_MS)
}

export function endOfTehranDay(d: Date): Date {
  return new Date(startOfTehranDay(d).getTime() + 24 * 60 * 60 * 1000 - 1)
}

/** کلید روز تقویمی تهران به شکل YYYY-MM-DD — برای سطربندی نمودار روند روزانه. */
export function tehranDayKey(d: Date): string {
  const shifted = new Date(d.getTime() + TEHRAN_OFFSET_MS)
  return shifted.toISOString().slice(0, 10)
}

/**
 * تبدیل بازهٔ from/to (رشته‌های تاریخ YYYY-MM-DD، همان چیزی که JalaliDatePicker
 * برمی‌گرداند) به بازهٔ UTC برای کوئری Prisma — با رعایت تلهٔ تایم‌زون بالا.
 */
export function tehranDateRangeToUtc(fromDateStr: string, toDateStr: string): { gte: Date; lte: Date } {
  return {
    gte: startOfTehranDay(new Date(fromDateStr)),
    lte: endOfTehranDay(new Date(toDateStr)),
  }
}

export function getTehranTodayIso(now: Date = new Date()): string {
  return tehranDayKey(now)
}

/** هفتهٔ شمسی از شنبه تا جمعه — نه یکشنبه تا شنبهٔ میلادی. */
export function getTehranThisWeekRange(now: Date = new Date()): { from: string; to: string } {
  const start = startOfTehranDay(now)
  const shifted = new Date(start.getTime() + TEHRAN_OFFSET_MS)
  const jsDay = shifted.getUTCDay() // 0=یکشنبه … 6=شنبه (میلادی)
  const daysSinceSaturday = (jsDay - 6 + 7) % 7
  const weekStart = new Date(start.getTime() - daysSinceSaturday * 24 * 60 * 60 * 1000)
  const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000)
  return { from: tehranDayKey(weekStart), to: tehranDayKey(weekEnd) }
}
