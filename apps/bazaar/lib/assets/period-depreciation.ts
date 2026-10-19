// فاز ۲۱ (سند fixed-assets.md §۵-۴): پوشش استهلاک یک دورهٔ مالی — خالص و بدون DB.
//
// 🔴 این ماژول هیچ `db` نمی‌بیند، هیچ import اجرایی از Prisma. ورودی‌اش واقعیت‌های
// از قبل خواندهشده است: ماه‌های جلالیِ دوره، مجموعهٔ اجراهای استهلاکِ موجود
// (`{ jalaliYear, jalaliMonth, totalAmount }`)، و `assetCount` — تعداد کل
// `FixedAsset`ای که این سازمان تا به‌حال داشته، حتی واگذارشده‌ها. خواندن این سه از
// دیتابیس کار `collect-period-inputs.ts` (کارت ۰۹) است — عیناً همان مرزی که
// `period-pl.ts` با جمع‌آوری‌کنندهٔ خودش دارد.
//
// تایپ enum از `@prisma/bazaar-client` فقط در زمان کامپایل است و با build حذف
// می‌شود (همان الگوی `lib/capital/weighted-capital.ts` و `lib/capital/profit-split.ts`)
// — مقادیرش هم‌جا به‌صورت رشتهٔ ثابت نوشته می‌شوند، نه با مقدار runtime پکیج.
import type { $Enums } from '@prisma/bazaar-client'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import { jalaliMonthRange, type JalaliRange } from '@/lib/periods/jalali-quarter'

export type DepreciationCoverage = $Enums.DepreciationCoverage

/** یک ماه جلالی — `jalaliMonth` یک‌پایه (۱..۱۲)، عیناً امضای `jalaliMonthRange`. */
export interface JalaliMonth {
  jalaliYear: number
  jalaliMonth: number
}

/**
 * یک اجرای استهلاک که برای این سازمان موجود است — فقط سه ستون لازم برای این تابع،
 * نه کل مدل `DepreciationRun`. ممکن است ماه‌هایی خارج از دورهٔ موردبررسی هم شامل
 * شود؛ این تابع فقط آن‌هایی را می‌شمارد که داخل `months` می‌افتند.
 */
export interface PeriodDepreciationRunFact {
  jalaliYear: number
  jalaliMonth: number
  totalAmount: number
}

export interface ResolvePeriodDepreciationInput {
  /** ماه‌های جلالیِ داخل دوره، به ترتیب — معمولاً خروجی `jalaliMonthsInRange`. */
  months: JalaliMonth[]
  /** اجراهای استهلاکی که این سازمان دارد (در هر ماهی، نه فقط داخل دوره). */
  runs: PeriodDepreciationRunFact[]
  /** تعداد کل `FixedAsset`ی که این سازمان تا به‌حال داشته — حتی واگذارشده‌ها. */
  assetCount: number
}

export interface ResolvePeriodDepreciationResult {
  /**
   * Σ `totalAmount` اجراهای استهلاک برای ماه‌های داخل دوره — یک تفکیکِ نمایشی از
   * عددی که از قبل داخل `periodExpenses` نشسته (بند ۵-۴ سند). 🔴 هرگز کسر اضافه از
   * `netProfit`، و هرگز از جمع `ExpenseDoc` بر اساس نام دسته — همیشه از خودِ ردیف‌های
   * اجرا.
   */
  depreciationExpense: number
  coverage: DepreciationCoverage
  /** ماه‌های داخل دوره که هیچ اجرایی ندارند، به ترتیبِ همان `months`. وقتی
   *  `coverage === 'NO_ASSET_REGISTER'` همیشه خالی است — سازمانی که دفتر دارایی
   *  ندارد چیزی را «جا نگذاشته». */
  missingMonths: JalaliMonth[]
}

function monthKey(m: JalaliMonth): string {
  return `${m.jalaliYear}-${m.jalaliMonth}`
}

/**
 * پوشش استهلاک یک دوره را تعیین می‌کند — سه حالت دقیق، بند ۵-۴ سند:
 *
 * - `assetCount === 0` ⟹ `NO_ASSET_REGISTER`، و این **همیشه برنده است**، حتی اگر
 *   اجراهای یتیم‌ماندهٔ دارایی‌های حذف‌شده هنوز وجود داشته باشند — سازمانی که کل
 *   دفتر دارایی‌اش را پاک کرده هنوز «بدون دفتر» است، نه `COVERED` (ق۵).
 * - هر ماه داخل دوره یک اجرا دارد ⟹ `COVERED`.
 * - در غیر این صورت ⟹ `PARTIAL`، با فهرست ماه‌های جامانده.
 */
export function resolvePeriodDepreciation(input: ResolvePeriodDepreciationInput): ResolvePeriodDepreciationResult {
  const totalByMonth = new Map<string, number>()
  for (const run of input.runs) {
    const key = monthKey(run)
    totalByMonth.set(key, (totalByMonth.get(key) ?? 0) + run.totalAmount)
  }

  let depreciationExpense = 0
  const missingMonths: JalaliMonth[] = []
  for (const month of input.months) {
    const amount = totalByMonth.get(monthKey(month))
    if (amount === undefined) {
      missingMonths.push(month)
    } else {
      depreciationExpense += amount
    }
  }

  if (input.assetCount === 0) {
    return { depreciationExpense, coverage: 'NO_ASSET_REGISTER', missingMonths: [] }
  }

  return {
    depreciationExpense,
    coverage: missingMonths.length === 0 ? 'COVERED' : 'PARTIAL',
    missingMonths,
  }
}

/**
 * ماه‌های جلالیِ یک `JalaliRange` را فهرست می‌کند، به ترتیب — روی `jalaliMonthRange`
 * ساخته شده (ق۴ پک)، بدون هیچ حساب تازهٔ تقویمی. یک فصل جلالی دقیقاً سه ماه است، ولی
 * این تابع عمومی نوشته شده تا مسیر گزارش ماهانه هم همین را استفاده کند، نه یک نسخهٔ
 * دوم.
 *
 * فقط عدد ماه (۱..۱۲) این‌جا جمع می‌شود — نه روز، نه ۲۹/۳۰ اسفند؛ مرز واقعی هر ماه را
 * خودِ `jalaliMonthRange` تعیین می‌کند (leap-safe، همان گارانتی `jalali-quarter.ts`).
 */
export function jalaliMonthsInRange(range: JalaliRange): JalaliMonth[] {
  const months: JalaliMonth[] = []
  let cursor: JalaliMonth = {
    jalaliYear: getJalaliYear(range.startDate),
    jalaliMonth: getJalaliMonth(range.startDate),
  }

  while (jalaliMonthRange(cursor.jalaliYear, cursor.jalaliMonth).startDate <= range.endDate) {
    months.push(cursor)
    cursor =
      cursor.jalaliMonth >= 12
        ? { jalaliYear: cursor.jalaliYear + 1, jalaliMonth: 1 }
        : { jalaliYear: cursor.jalaliYear, jalaliMonth: cursor.jalaliMonth + 1 }
  }

  return months
}
