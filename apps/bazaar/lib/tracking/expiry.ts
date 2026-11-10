// فاز ۲۷ کارت ۰۹ (Q31=الف): طبقه‌بندی وضعیت انقضای یک پارتی — هشدار نزدیک انقضا در
// صندوق و فهرست کالا، به تعداد روزی که سازمان تنظیم کرده (`Organization.expiryWarnDays`،
// پیش‌فرض Q31-ج = ۳۰؛ آن عدد فقط در همان ستون زندگی می‌کند، این‌جا هاردکد نمی‌شود).
//
// ⚠️ مقایسه روی **روز تقویمی تهران** است، نه فاصلهٔ میلی‌ثانیه‌ای: پارتی‌ای که «امروز»
// منقضی می‌شود هنوز منقضی نشده (Q31 متن کارت). همان الگوی `lib/shift/is-stale-shift.ts`
// (کلید روز با `en-CA` + `Asia/Tehran`) برای همین مرز میان دو زمان.

const TEHRAN_TZ = 'Asia/Tehran'

/** «کلید روز» تقویم تهران، مثل 2026-09-01 — برای مقایسهٔ روزِ دو زمان بدون اثر ساعت/دقیقه */
function tehranDayKey(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: TEHRAN_TZ })
}

/** اختلاف روزهای تقویمی بین دو کلید روز (b − a)، مثبت = b بعد از a */
function dayDiff(fromKey: string, toKey: string): number {
  const a = new Date(`${fromKey}T00:00:00Z`).getTime()
  const b = new Date(`${toKey}T00:00:00Z`).getTime()
  return Math.round((b - a) / 86_400_000)
}

export type BatchExpiryStatus = 'OK' | 'NEAR_EXPIRY' | 'EXPIRED'

export interface ClassifyBatchInput {
  /** انقضای پارتی؛ `null` = بی‌انقضا (مثلاً پارتی «نامعلوم (اولیه)» Q34) */
  expiresAt: Date | null
  /** زمان مرجع؛ برای تست قابل تزریق */
  now: Date
  /** روزهای هشدار نزدیک‌انقضا — تنظیم سازمان، نه مقدار ثابت این فایل */
  warnDays: number
}

export function classifyBatch({ expiresAt, now, warnDays }: ClassifyBatchInput): BatchExpiryStatus {
  if (!expiresAt) return 'OK'
  const daysUntilExpiry = dayDiff(tehranDayKey(now), tehranDayKey(expiresAt))
  if (daysUntilExpiry < 0) return 'EXPIRED'
  if (daysUntilExpiry <= warnDays) return 'NEAR_EXPIRY'
  return 'OK'
}
