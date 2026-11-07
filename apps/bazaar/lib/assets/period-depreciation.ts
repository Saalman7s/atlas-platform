// فاز ۲۱ (سند fixed-assets.md §۵-۴، ق۱۳ پک): پوشش استهلاک یک دورهٔ مالی — خالص و بدون DB.
//
// 🔴 این ماژول هیچ `db` نمی‌بیند، هیچ import اجرایی از Prisma. ورودی‌اش واقعیت‌های
// از قبل خواندهشده است: ماه‌های جلالیِ دوره، مجموعهٔ اجراهای استهلاکِ موجود
// (`{ jalaliYear, jalaliMonth, totalAmount }`)، `assetCount` — تعداد کل
// `FixedAsset`ای که این سازمان تا به‌حال داشته، حتی «نه مشمول» و واگذارشده‌ها — و
// `assets` — فقط دارایی‌های **در خدمت** (`depreciationStartJalali* غیر NULL`)،
// به شکل `DepreciableAsset` کامل (کارت ۰۲). این دو عدد/آرایه عمداً متفاوت‌اند:
// `assetCount` برای ق۵ (برنده‌شدنِ `NO_ASSET_REGISTER` حتی روی دفتر خالی‌شده) و
// `assets` برای تشخیص این‌که یک ماه واقعاً «انتظار می‌رفت» یا نه (ق۱۳ بند ۱، OQ-5 = ب).
// خواندن این‌ها از دیتابیس کار `collect-period-inputs.ts` (کارت ۰۹/۳۶) است — عیناً
// همان مرزی که `period-pl.ts` با جمع‌آوری‌کنندهٔ خودش دارد.
//
// تایپ enum از `@prisma/bazaar-client` فقط در زمان کامپایل است و با build حذف
// می‌شود (همان الگوی `lib/capital/weighted-capital.ts` و `lib/capital/profit-split.ts`)
// — مقادیرش هم‌جا به‌صورت رشتهٔ ثابت نوشته می‌شوند، نه با مقدار runtime پکیج.
import type { $Enums } from '@prisma/bazaar-client'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import { jalaliMonthRange, type JalaliRange } from '@/lib/periods/jalali-quarter'
import { monthlyDepreciation, type DepreciableAsset } from './depreciation-schedule'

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
  /** تعداد کل `FixedAsset`ی که این سازمان تا به‌حال داشته — «نه مشمول» و
   *  واگذارشده‌ها هم حساب می‌شوند. فقط برای ق۵ (`NO_ASSET_REGISTER`)؛ برای تشخیص
   *  ماه «انتظاررفته» از `assets` استفاده می‌شود، نه از این عدد. */
  assetCount: number
  /**
   * فقط دارایی‌های **در خدمت** (`depreciationStartJalali* غیر NULL`)، کامل برای
   * `monthlyDepreciation` — واگذارشده‌ها هم با `disposedAtJalali*` پرشده‌شان
   * می‌آیند، چون ماه‌های پیش از واگذاری‌شان هنوز می‌تواند «انتظار رفته» باشد.
   * دارایی‌ای که هنوز هیچ تاریخ شروعی نگرفته (ق۱۳ بند ۱) هرگز این‌جا نیست.
   */
  assets: DepreciableAsset[]
}

export interface ResolvePeriodDepreciationResult {
  /**
   * Σ `totalAmount` اجراهای استهلاک برای ماه‌های داخل دوره — یک تفکیکِ نمایشی از
   * عددی که از قبل داخل `periodExpenses` نشسته (بند ۵-۴ سند). 🔴 هرگز کسر اضافه از
   * `netProfit`، و هرگز از جمع `ExpenseDoc` بر اساس نام دسته — همیشه از خودِ ردیف‌های
   * اجرا. یک اجرای یتیم‌ماندهٔ ماهی که دیگر «انتظار» نمی‌رود هم این‌جا شمرده می‌شود —
   * پول واقعی است، چه آن ماه امروز انتظار برود چه نرود.
   */
  depreciationExpense: number
  coverage: DepreciationCoverage
  /** ماه‌های داخل دوره که هم «انتظار می‌رفت» (یعنی دست‌کم یک دارایی آن ماه استهلاکِ
   *  غیرصفر می‌گرفت) هم هیچ اجرایی ندارند، به ترتیبِ همان `months`. وقتی
   *  `coverage === 'NO_ASSET_REGISTER'` همیشه خالی است — سازمانی که دفتر دارایی
   *  ندارد چیزی را «جا نگذاشته». */
  missingMonths: JalaliMonth[]
  /** همان `assetCount` ورودی، پس‌انداز شده روی خروجی — کارت ۴۳ از `inputs` می‌خواندش،
   *  نه از یک کوئری دوم. */
  assetCount: number
  /**
   * OQ-6 = ب — قید اطلاعاتی تازه: `assetCount > 0` و **هیچ** ماهِ دوره انتظار
   * نمی‌رفت (نه یک دارایی در خدمت، نه یک ماهِ واجد شرایط). این یک حالت چهارم در
   * `DepreciationCoverage` نیست — سازمانی که همهٔ دارایی‌هایش «نه مشمول»اند یا عمر
   * مفیدشان تمام شده، هنوز `COVERED` است (چون چیزی جا نمانده)، فقط این پرچم جداگانه
   * خبر می‌دهد که آن `COVERED` از سر «هیچ انتظاری نبود» است، نه از سر «همه‌چیز اجرا
   * شد». روی `NO_ASSET_REGISTER` همیشه `false` است — آن حالت خودش قید جداگانه دارد.
   */
  noneSubject: boolean
}

function monthKey(m: JalaliMonth): string {
  return `${m.jalaliYear}-${m.jalaliMonth}`
}

/** آیا دست‌کم یک دارایی در خدمت، در این ماه استهلاکِ غیرصفر می‌گیرد؟ دقیقاً مکملِ
 *  `NothingToDepreciateError` (`run-depreciation.ts`) — همان فرمول، همان گاردها
 *  (پیش از شروع، بعد از واگذاری، بعد از پایان عمر مفید/`salvageValue`)، بدون
 *  نزدیک‌سازی با مقایسهٔ خامِ ماه شروع/واگذاری که OQ-5 = ب را برای یک دارایی
 *  کامل‌استهلاک‌شده یا دارایی‌ای با `salvageValue` بزرگ غلط می‌کرد. */
function monthIsExpected(assets: DepreciableAsset[], month: JalaliMonth): boolean {
  return assets.some((asset) => monthlyDepreciation(asset, month.jalaliYear, month.jalaliMonth).amount > 0)
}

/**
 * پوشش استهلاک یک دوره را تعیین می‌کند — سه حالت دقیق، بند ۵-۴ سند + ق۱۳ بند ۱:
 *
 * - `assetCount === 0` ⟹ `NO_ASSET_REGISTER`، و این **همیشه برنده است**، حتی اگر
 *   اجراهای یتیم‌ماندهٔ دارایی‌های حذف‌شده هنوز وجود داشته باشند — سازمانی که کل
 *   دفتر دارایی‌اش را پاک کرده هنوز «بدون دفتر» است، نه `COVERED` (ق۵).
 * - هر ماهِ **انتظاررفتهٔ** داخل دوره یک اجرا دارد ⟹ `COVERED`. ماهی که هیچ دارایی
 *   در خدمتی استهلاکِ غیرصفر در آن نمی‌گرفت اصلاً انتظار نمی‌رفت، پس نبودِ اجرایش
 *   «جاماندگی» نیست — نه یک دارایی تازهٔ «نه مشمول» (ق۱۳ بند ۱)، نه یک دارایی که
 *   پیش از این ماه شروع نشده، نه یک دارایی که در این ماه یا قبلش واگذار شده، نه
 *   یک دارایی که عمر مفیدش (یا `salvageValue`اش) تمام شده (OQ-5 = ب).
 * - در غیر این صورت ⟹ `PARTIAL`، با فهرست ماه‌های انتظاررفته‌ای که جامانده‌اند.
 */
export function resolvePeriodDepreciation(input: ResolvePeriodDepreciationInput): ResolvePeriodDepreciationResult {
  const totalByMonth = new Map<string, number>()
  for (const run of input.runs) {
    const key = monthKey(run)
    totalByMonth.set(key, (totalByMonth.get(key) ?? 0) + run.totalAmount)
  }

  let depreciationExpense = 0
  let anyMonthExpected = false
  const missingMonths: JalaliMonth[] = []
  for (const month of input.months) {
    const amount = totalByMonth.get(monthKey(month))
    // یک اجرای یتیم‌ماندهٔ ماهِ غیرمنتظره هم پول واقعی است — همیشه جمع می‌شود،
    // صرف‌نظر از این‌که آن ماه امروز انتظار برود یا نه.
    if (amount !== undefined) depreciationExpense += amount

    if (monthIsExpected(input.assets, month)) {
      anyMonthExpected = true
      if (amount === undefined) missingMonths.push(month)
    }
  }

  if (input.assetCount === 0) {
    return { depreciationExpense, coverage: 'NO_ASSET_REGISTER', missingMonths: [], assetCount: 0, noneSubject: false }
  }

  return {
    depreciationExpense,
    coverage: missingMonths.length === 0 ? 'COVERED' : 'PARTIAL',
    missingMonths,
    assetCount: input.assetCount,
    noneSubject: !anyMonthExpected,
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
