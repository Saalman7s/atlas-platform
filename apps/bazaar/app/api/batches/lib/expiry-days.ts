// فاز ۲۷ کارت ۲۴ — «چند روز تا انقضا»، فقط برای نمایش و برای باریک‌کردن کوئری.
//
// 🔴 طبقه‌بندی این‌جا تکرار نمی‌شود: وضعیت پارتی همیشه از `classifyBatch` کارت ۰۹
// می‌آید. این فایل فقط *عدد روز* را می‌دهد، چون کارت ۲۴ می‌خواهد فروشنده ببیند «۳۰»
// از کجا آمده («۱۲ روز تا انقضا، آستانهٔ هشدار ۳۰ روز») و کارت ۰۹ آن عدد را صادر
// نمی‌کند. عدد و وضعیت باید همیشه با هم بخوانند — تست `batches.server.test.ts`
// دقیقاً همین هم‌خوانی را روی مرز می‌سنجد.
//
// همان قرارداد کارت ۰۹: مقایسه روی **روز تقویمی تهران**، نه فاصلهٔ میلی‌ثانیه‌ای —
// پارتی‌ای که «امروز» منقضی می‌شود هنوز منقضی نشده (۰ روز، نه ‎-۱).
const TEHRAN_TZ = 'Asia/Tehran'
const DAY_MS = 86_400_000

function tehranDayKey(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: TEHRAN_TZ })
}

/**
 * روزهای تقویمی باقی‌مانده تا انقضا. مثبت = هنوز نرسیده، ۰ = همین امروز، منفی =
 * گذشته. `null` برای پارتی بی‌انقضا (پارتی «نامعلوم (اولیه)» Q34).
 */
export function daysUntilExpiry(expiresAt: Date | null | undefined, now: Date): number | null {
  if (!expiresAt) return null
  const a = new Date(`${tehranDayKey(now)}T00:00:00Z`).getTime()
  const b = new Date(`${tehranDayKey(expiresAt)}T00:00:00Z`).getTime()
  return Math.round((b - a) / DAY_MS)
}

/**
 * 🔴 پنجرهٔ **عمداً یک‌روز گشادتر** برای کوئری، نه مرز نهایی.
 *
 * تله‌ای که این‌جا خورده می‌شود: «روز تقویمی تهران» با «نیمه‌شب UTC» یکی نیست
 * (تهران +۳:۳۰). پارتی‌ای که `expiresAt = ۲۱:۰۰Z` دارد، به وقت تهران **فردا**ست.
 * اگر مرز کوئری را مستقیم از کلید روز بسازیم، همان ردیف یک روز اشتباه طبقه‌بندی
 * می‌شود و فهرست با `classifyBatch` اختلاف پیدا می‌کند — دقیقاً همان مرزی که متن
 * کارت («boundary day included») رویش حساس است.
 *
 * راه‌حل: کوئری پنجرهٔ گشاد را از ایندکس
 * `@@index([organizationId, productId, expiresAt])` می‌گیرد و فیلتر **دقیق** با
 * `daysUntilExpiry` روی همان چند ردیف در حافظه انجام می‌شود. گشادی پنجره یک روز
 * است، یعنی هیچ‌وقت بیش از یک روز ردیف اضافه خوانده نمی‌شود.
 */
export function nearExpiryWindow(now: Date, warnDays: number): { gte: Date; lte: Date } {
  const start = new Date(`${tehranDayKey(now)}T00:00:00Z`).getTime()
  return {
    gte: new Date(start - DAY_MS),
    lte: new Date(start + (warnDays + 1) * DAY_MS),
  }
}

/** پنجرهٔ گشادِ «منقضی‌شده» — باز هم فیلتر دقیق با `daysUntilExpiry` انجام می‌شود. */
export function expiredWindow(now: Date): { lte: Date } {
  const start = new Date(`${tehranDayKey(now)}T00:00:00Z`).getTime()
  return { lte: new Date(start + DAY_MS) }
}
