/**
 * تشخیص شیفتی که «از روز قبل باز مانده».
 *
 * محرک از میدان (۱۴۰۵/۰۶/۱۱): روی نصب تعاونی یک شیفت از ۳۱ مرداد تا ۱۰ روز بعد باز
 * مانده بود. چون `/api/shifts/active` هر شیفت `OPEN` کاربر را برمی‌گرداند بدون توجه
 * به تاریخش، آن شیفت همچنان «شیفت فعال» شمرده می‌شد — یعنی فروش امروز **بی‌صدا** به
 * شیفت روز قبل می‌چسبید و شمارش کشو معنایش را از دست می‌داد. هیچ هشداری هم نبود.
 *
 * ⚠️ مقایسه روی **روز تقویمی تهران** است، نه «۲۴ ساعت گذشته»: شیفتی که ساعت ۲۳ باز
 * شده و ساعت ۱ بامداد هنوز باز است، همان شیفت شب است و کهنه نیست؛ ولی شیفتی که
 * دیروز ساعت ۹ صبح باز شده امروز ساعت ۹ صبح قطعاً کهنه است. اختلاف ساعتی این دو را
 * از هم تشخیص نمی‌دهد.
 */

const TEHRAN_TZ = 'Asia/Tehran'

/** «کلید روز» تقویم تهران، مثل 2026-09-01 — برای مقایسهٔ روزِ دو زمان */
function tehranDayKey(date: Date): string {
  // en-CA خروجی YYYY-MM-DD می‌دهد که مستقیم قابل مقایسهٔ رشته‌ای است
  return date.toLocaleDateString('en-CA', { timeZone: TEHRAN_TZ })
}

/**
 * آیا این شیفت پیش از «امروز» (به وقت تهران) باز شده؟
 * @param openedAt زمان باز شدن شیفت
 * @param now      زمان مرجع؛ برای تست قابل تزریق
 */
export function isStaleShift(openedAt: string | Date, now: Date = new Date()): boolean {
  const opened = typeof openedAt === 'string' ? new Date(openedAt) : openedAt
  if (Number.isNaN(opened.getTime())) return false
  return tehranDayKey(opened) < tehranDayKey(now)
}

/** چند روز تقویمی از باز شدن شیفت گذشته — برای پیام «۳ روز باز مانده» */
export function staleShiftDays(openedAt: string | Date, now: Date = new Date()): number {
  const opened = typeof openedAt === 'string' ? new Date(openedAt) : openedAt
  if (Number.isNaN(opened.getTime())) return 0
  const a = new Date(tehranDayKey(opened) + 'T00:00:00Z').getTime()
  const b = new Date(tehranDayKey(now) + 'T00:00:00Z').getTime()
  return Math.max(0, Math.round((b - a) / 86_400_000))
}
