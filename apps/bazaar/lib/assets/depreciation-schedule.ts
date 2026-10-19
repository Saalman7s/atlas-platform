// فاز ۲۱ گام ۲ (سند بند ۵-۱): محاسبهٔ استهلاک ماهانهٔ یک دارایی ثابت — خالص.
//
// 🔴 این ماژول هیچ `db`، هیچ import از `@prisma/bazaar-client` و هیچ دانشی از وضعیت سند
// ندارد — دقیقاً همان مرز `lib/periods/period-pl.ts`. خواندن `FixedAsset`/`AssetDisposal`
// از دیتابیس و تبدیل `disposedAt`/وضعیت به اعداد ساده کار لایهٔ خواننده است (کارت ۰۵/۰۳)،
// نه این فایل. `DepreciationMethod`/`AssetStatus` این‌جا به‌صورت literal type تکرار
// می‌شوند — بدون import مقدار از کلاینت Prisma، فقط شکل.
//
// مبالغ همه `Int` تومان‌اند؛ هیچ `Decimal` و هیچ عدد اعشاری ذخیره یا برگردانده نمی‌شود.
// اگر یک‌جا نیاز به سرشکن‌کردن یک مجموع بین چند ردیف بود، از `splitProportional`
// (`lib/money/allocate.ts`) استفاده کنید — سرشکن‌کنندهٔ دوم اینجا نوشته نشده.

/** دو روش استهلاک — سند بند ۳-۲. مقدارها عیناً با enum `DepreciationMethod` یکی است. */
export type AssetDepreciationMethod = 'STRAIGHT_LINE' | 'DECLINING_BALANCE'

/**
 * ورودی خالص یک دارایی — همان فیلدهای `FixedAsset` که برای فرمول لازم است، به‌اضافهٔ
 * ماه واگذاری (اگر واگذار شده) به‌صورت دو عدد ساده، نه یک رابطهٔ `AssetDisposal`.
 *
 * `disposedAtJalaliYear`/`disposedAtJalaliMonth` — `null` یعنی دارایی هنوز `ACTIVE` است؛
 * این فایل `status` را نمی‌خواند، فقط این دو فیلد را. خوانندهٔ دیتابیس (کارت ۰۵/۰۳) آن‌ها
 * را از `AssetDisposal.disposedAt` با `getJalaliYear`/`getJalaliMonth` می‌سازد.
 */
export interface DepreciableAsset {
  cost: number
  salvageValue: number
  method: AssetDepreciationMethod
  /** فقط برای `STRAIGHT_LINE` لازم است. */
  usefulLifeYears: number | null
  /** فقط برای `DECLINING_BALANCE` لازم است. */
  annualRatePercent: number | null
  depreciationStartJalaliYear: number
  depreciationStartJalaliMonth: number
  /** بند ۳-۲ — فقط ارزش دفتری آغازین را کم می‌کند، هزینهٔ هیچ ماهی نیست. */
  priorAccumulatedDepreciation: number
  /** `null` = دارایی `ACTIVE`. غیر `null` = ماه جلالی واگذاری؛ آن ماه خودش استهلاک کامل می‌گیرد. */
  disposedAtJalaliYear: number | null
  disposedAtJalaliMonth: number | null
}

export interface MonthlyDepreciationResult {
  /** استهلاک همین ماه — قبل از شروع، بعد از ماه واگذاری، یا بعد از پایان عمر: همیشه ۰. */
  amount: number
  /** ارزش دفتری در ابتدای همین ماه (قبل از کسر `amount`). */
  openingBookValue: number
  /** `openingBookValue − amount`. */
  closingBookValue: number
}

/** شاخص قابل‌مقایسهٔ یک ماه جلالی — فقط برای ترتیب/تفاضل داخلی این فایل. */
function monthIndex(jalaliYear: number, jalaliMonth: number): number {
  return jalaliYear * 12 + jalaliMonth
}

function fromMonthIndex(index: number): { jalaliYear: number; jalaliMonth: number } {
  const jalaliMonth = ((index - 1) % 12) + 1
  const jalaliYear = (index - jalaliMonth) / 12
  return { jalaliYear, jalaliMonth }
}

/** گارد مقدار الزامی هر روش — خطای روشن به‌جای `NaN` خاموش در وسط فرمول. */
function requirePositive(value: number | null, field: string, method: AssetDepreciationMethod): number {
  if (value === null || value <= 0) {
    throw new Error(`depreciation-schedule: ${field} برای روش ${method} باید عددی مثبت باشد`)
  }
  return value
}

/**
 * موتور مشترک: ارزش دفتری/استهلاک دقیقاً در یک ماه جلالی هدف را با پیاده‌روی از
 * `depreciationStart*` تا همان ماه بازمی‌سازد — به همان دلیلی که `valueStockAt` دفتر
 * `StockMove` را از ابتدا بازمی‌سازد، نه از یک کش. بدون replay کردن ردیف‌های
 * `DepreciationEntry` از دیتابیس، چون این فایل اصلاً دیتابیس نمی‌شناسد.
 *
 * `DECLINING_BALANCE`: نرخ روی ارزش دفتری **ابتدای سال جلالی** اعمال می‌شود (بند ۵-۱) —
 * یعنی دوازده ماه یک سال همه یک عدد می‌گیرند. «ابتدای سال» برای اولین سال ناقص (وقتی
 * `depreciationStartJalaliMonth` > ۱) همان ارزش دفتری آغازین است، چون پیش از شروع هیچ
 * استهلاکی نخورده — این خودش از حلقه بیرون می‌آید، نیازی به حالت ویژه نیست.
 *
 * 🔴 هر دو روش یک گارد مشترک دارند: ارزش دفتری هرگز زیر `salvageValue` نمی‌رود. برای
 * `STRAIGHT_LINE` این یعنی `priorAccumulatedDepreciation` بزرگ می‌تواند استهلاک را خیلی
 * زودتر از پایان نامی عمر مفید متوقف کند — فرمول خام نادیده‌اش می‌گرفت (محک ممیزی).
 */
function walk(asset: DepreciableAsset, targetJalaliYear: number, targetJalaliMonth: number): MonthlyDepreciationResult {
  const initialBookValue = asset.cost - asset.priorAccumulatedDepreciation
  const startIndex = monthIndex(asset.depreciationStartJalaliYear, asset.depreciationStartJalaliMonth)
  const targetIndex = monthIndex(targetJalaliYear, targetJalaliMonth)

  // قاعدهٔ قطع ۱: پیش از depreciationStart هیچ ردیفی نیست.
  if (targetIndex < startIndex) {
    return { amount: 0, openingBookValue: initialBookValue, closingBookValue: initialBookValue }
  }

  const disposalIndex =
    asset.disposedAtJalaliYear !== null && asset.disposedAtJalaliMonth !== null
      ? monthIndex(asset.disposedAtJalaliYear, asset.disposedAtJalaliMonth)
      : null

  const base = asset.cost - asset.salvageValue
  const totalLifeMonths =
    asset.method === 'STRAIGHT_LINE' ? requirePositive(asset.usefulLifeYears, 'usefulLifeYears', asset.method) * 12 : null
  // ماه‌های میانی Math.round می‌خورند؛ ماه آخر مانده را جذب می‌کند (base − Σ ماه‌های قبل).
  // Σ ماه‌های قبل = flatMonthlyAmount × (totalLifeMonths − 1) چون هر ماه میانی دقیقاً
  // همین مقدار گرفته — مگر واگذاری زودتر قطعش کرده باشد، که در آن صورت اصلاً به شاخهٔ
  // «ماه آخر» نمی‌رسیم (پایین، شرط واگذاری زودتر بررسی می‌شود).
  const flatMonthlyAmount = totalLifeMonths !== null ? Math.round(base / totalLifeMonths) : null

  let bookValue = initialBookValue
  let bookValueAtStartOfYear = initialBookValue
  let currentYear = asset.depreciationStartJalaliYear
  let opening = initialBookValue
  let amount = 0
  let closing = initialBookValue

  for (let idx = startIndex, monthsElapsed = 1; idx <= targetIndex; idx++, monthsElapsed++) {
    const { jalaliYear } = fromMonthIndex(idx)

    if (jalaliYear !== currentYear) {
      currentYear = jalaliYear
      bookValueAtStartOfYear = bookValue
    }

    opening = bookValue
    let rawAmount: number

    if (disposalIndex !== null && idx > disposalIndex) {
      // قاعدهٔ قطع ۲: بعد از ماه واگذاری هیچ ردیفی نیست؛ خودِ ماه واگذاری (idx === disposalIndex)
      // از این شرط رد نمی‌شود و استهلاک کامل می‌گیرد.
      rawAmount = 0
    } else if (asset.method === 'STRAIGHT_LINE') {
      if (monthsElapsed > totalLifeMonths!) {
        rawAmount = 0 // بعد از پایان عمر مفید، ارزش دفتری ثابت می‌ماند
      } else if (monthsElapsed === totalLifeMonths) {
        rawAmount = base - flatMonthlyAmount! * (totalLifeMonths - 1) // ماه آخر: جذب مانده
      } else {
        rawAmount = flatMonthlyAmount!
      }
    } else {
      const annualRatePercent = requirePositive(asset.annualRatePercent, 'annualRatePercent', asset.method)
      rawAmount = Math.round((bookValueAtStartOfYear * annualRatePercent) / 1200)
    }

    // 🔴 گارد مشترک هر دو روش: ارزش دفتری هرگز زیر salvageValue نمی‌رود. برای
    // DECLINING_BALANCE این خودِ رفتار طبیعی است (بند ۵-۱)؛ برای STRAIGHT_LINE وقتی
    // priorAccumulatedDepreciation بزرگ است، ۶۰ ماه فرمول خام می‌تواند خیلی زودتر از
    // «ماه آخرِ» نامی به salvageValue برسد — این‌جا همان ماهی که می‌رسد مانده را جذب
    // می‌کند (maxAllowed دقیق، بدون گرد کردن) و ماه‌های بعدی صفرند، بدون نیاز به شاخهٔ
    // جدا. prior=0 این شرط را هیچ‌وقت زودتر از ماه آخر فعال نمی‌کند، چون فرمول «ماه
    // آخر» از قبل دقیقاً همین مقدار را تولید می‌کند (جبر: maxAllowed آن ماه == rawAmount).
    const maxAllowed = opening - asset.salvageValue
    amount = maxAllowed <= 0 ? 0 : Math.min(Math.max(rawAmount, 0), maxAllowed)

    closing = opening - amount
    bookValue = closing
  }

  return { amount, openingBookValue: opening, closingBookValue: closing }
}

/**
 * استهلاک، ارزش دفتری ابتدا و انتهای همین ماه برای یک دارایی — فرمول بند ۵-۱ به‌اضافهٔ
 * سه قاعدهٔ قطع (قبل از شروع، بعد از واگذاری، ماه آخر جذب مانده).
 */
export function monthlyDepreciation(asset: DepreciableAsset, jalaliYear: number, jalaliMonth: number): MonthlyDepreciationResult {
  return walk(asset, jalaliYear, jalaliMonth)
}

/**
 * ارزش دفتری دارایی در پایان یک ماه جلالی دلخواه — با پیاده‌روی از `depreciationStart*`،
 * بدون نیاز به ردیف‌های `DepreciationEntry` که صدازننده (مثلاً صفحهٔ جزئیات دارایی یا
 * محاسبهٔ `bookValueAtDisposal`) آن‌ها را از دیتابیس ندارد یا نمی‌خواهد بخواند.
 */
export function bookValueAt(asset: DepreciableAsset, jalaliYear: number, jalaliMonth: number): number {
  return walk(asset, jalaliYear, jalaliMonth).closingBookValue
}
