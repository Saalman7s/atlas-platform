// فاز ۱۷ گام ۵ — کارت ۱۶ (نقص اندازه‌گیری‌شده توسط impl-verify، کارت ۱۳ اجرای A،
// ۱۴۰۵/۰۷/۲۵): تبدیل یک تاریخ تقویمی (روز) + basis به لحظهٔ دقیقی که ارزش‌گذاری
// موجودی باید در آن محاسبه شود.
//
// 🔴 `OPENING_SEED` باید دقیقاً روی اولین لحظهٔ آن روز بنشیند — «موجودی پیش از هر
// حرکت آن روز» (PACK.md ق۲ بند ۲). این دقیقاً `jalaliQuarterRange(...).startDate`
// است (lib/periods/jalali-quarter.ts، خودش `startOfTehranDay` روی نیمه‌شب تهران)،
// چون `resolveOpeningInventoryValue` (lib/periods/collect-period-inputs.ts) اسنپ‌شات
// OPENING_SEED را با تطابق دقیق `asOf === range.startDate` می‌جوید، نه یک بازهٔ روزانه.
// پیش از این کارت، روت همهٔ basisها را به `endOfTehranDay` می‌برد — یعنی آن تطابق
// هرگز برقرار نمی‌شد و بستن اولین دورهٔ هر سازمانی برای همیشه ۴۲۲ می‌گرفت.
//
// `MONTH_END`/`PERIOD_END` برعکس‌اند: باید **آخرین** لحظهٔ همان روز را بگیرند تا
// حرکت‌های خودِ آن روز هم در ارزش بسته‌شدن دوره شمرده شوند.
import { endOfTehranDay, startOfTehranDay } from '@/lib/reports/date-range'

export type ValuationBasis = 'OPENING_SEED' | 'MONTH_END' | 'PERIOD_END'

/**
 * `dateOnly` باید یک Date باشد که فقط بخش تاریخ‌اش معنا دارد (ساعتش بی‌اهمیت است) —
 * `startOfTehranDay`/`endOfTehranDay` همان روز تهرانی را از رویش بازمی‌سازند، دقیقاً
 * همان قرارداد `tehranDateRangeToUtc`.
 */
export function resolveValuationAsOf(dateOnly: Date, basis: ValuationBasis): Date {
  return basis === 'OPENING_SEED' ? startOfTehranDay(dateOnly) : endOfTehranDay(dateOnly)
}
