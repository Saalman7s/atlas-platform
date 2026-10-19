// فاز ۲۱ کارت ۰۷ (سند بند ۳-۴ · ۶): ارزش دفتری و نتیجهٔ واگذاری/کنارگذاری یک دارایی ثابت — خالص.
//
// 🔴 این ماژول هیچ `db`، هیچ import از `@prisma/bazaar-client` و هیچ دانشی از وضعیت سند
// ندارد — دقیقاً همان مرز `depreciation-schedule.ts`/`period-pl.ts`. خواندن `FixedAsset`
// و جمع‌زدن ردیف‌های `DepreciationEntry` کار لایهٔ خوانندهٔ دیتابیس است (مسیر API همین
// کارت)، نه این فایل. مبالغ همه `Int` تومان‌اند.
//
// `bookValueAtDisposal = cost − priorAccumulatedDepreciation − Σ DepreciationEntry.amount`
// — جمعِ ردیف‌های **واقعاً ثبت‌شدهٔ** استهلاک، نه بازسازی از فرمول (`bookValueAt` در
// `depreciation-schedule.ts`). این دو باید همیشه یکی باشند چون فرمول decterministik
// است، ولی این فایل عمداً از منبع «آنچه واقعاً اجرا و ثبت شده» می‌خواند — همان چیزی که
// کارت خواسته — تا اگر روزی اجرای استهلاک و فرمول از هم جدا افتادند (مثلاً نرخ یک
// `AssetGroup` بعداً عوض شد)، ارزش دفتری واگذاری همیشه روی **تاریخچهٔ واقعی** بماند، نه
// یک بازمحاسبهٔ فرضی.

/** دو رویداد خروج از دفتر دارایی — عیناً `AssetDisposalKind` اسکیما. */
export type AssetDisposalKind = 'SALE' | 'SCRAP' | 'LOSS'

export interface DisposeAssetInput {
  /** `FixedAsset.cost` */
  cost: number
  /** `FixedAsset.priorAccumulatedDepreciation` — بند ۳-۲: هزینهٔ هیچ ماهی نیست. */
  priorAccumulatedDepreciation: number
  /** Σ `DepreciationEntry.amount` برای همین دارایی، روی همهٔ اجراهای ثبت‌شده تا امروز. */
  postedDepreciationTotal: number
  /** عایدیِ واگذاری — پیش‌فرض ۰ در لایهٔ API، نه این‌جا (این تابع مقدار صریح می‌خواهد). */
  proceeds: number
  kind: AssetDisposalKind
}

export interface DisposeAssetResult {
  bookValueAtDisposal: number
  /** `proceeds − bookValueAtDisposal`. */
  result: number
  /**
   * 🔴 بند ۶: فقط وقتی `result < 0` مقدار دارد (قدر مطلق `result`) — سند هزینهٔ
   * سیستم‌ساختهٔ زیان واگذاری. `result >= 0` یعنی `null`: نه سود واگذاری (`result > 0`)
   * هیچ سندی می‌سازد و نه حالت `result === 0`.
   */
  lossExpenseAmount: number | null
}

/**
 * ارزش دفتری و نتیجهٔ واگذاری یک دارایی — بند ۳-۴ و ۶ سند.
 *
 * دو گارد، هر دو همان قاعدهٔ کارت (نه فقط zod لایهٔ API — این تابع مستقل فراخوانی‌پذیر
 * است و نباید به اعتبارسنجی بالادستی تکیه کند):
 *   - عایدی هرگز منفی نیست.
 *   - `SCRAP`/`LOSS` باید `proceeds === 0` باشد؛ فقط `SALE` می‌تواند عایدی مثبت داشته باشد.
 *
 * و یک گاردِ سوم که سند نخواسته ولی این فایل اضافه می‌کند: ارزش دفتری واگذاری هرگز
 * نباید منفی شود — طبق بند ۵-۱ قاعدهٔ قطع ۱، Σ استهلاک هرگز از `cost − salvageValue`
 * بیشتر نمی‌شود، پس `cost − priorAccumulatedDepreciation − Σ amount` باید همیشه
 * `>= salvageValue >= 0` بماند؛ اگر نشد، یک دادهٔ ناسازگار (مثلاً دستی در DB خراب‌شده)
 * است و باید با خطای روشن متوقف شود، نه با یک «سود» بی‌معنا که از این ناسازگاری
 * زاده شده.
 */
export function computeDisposal(input: DisposeAssetInput): DisposeAssetResult {
  if (input.proceeds < 0) {
    throw new Error('dispose-asset: عایدی واگذاری نمی‌تواند منفی باشد')
  }
  if ((input.kind === 'SCRAP' || input.kind === 'LOSS') && input.proceeds !== 0) {
    throw new Error(`dispose-asset: عایدیِ واگذاری از نوع ${input.kind} باید صفر باشد`)
  }

  const bookValueAtDisposal = input.cost - input.priorAccumulatedDepreciation - input.postedDepreciationTotal
  if (bookValueAtDisposal < 0) {
    throw new Error('dispose-asset: ارزش دفتری محاسبه‌شده منفی است — استهلاک ثبت‌شده با cost ناسازگار است')
  }

  const result = input.proceeds - bookValueAtDisposal

  return {
    bookValueAtDisposal,
    result,
    lossExpenseAmount: result < 0 ? -result : null,
  }
}
