// فاز ۱۰ (docs/bazaar/features/inventory.md بند ۴، «قیمت تمام‌شدهٔ هر واحد»).
// تصمیم سعید: مدل «الف» — یک کالا، دو واحد، همیشه یک قیمت. یعنی هیچ نیازی به تبدیل
// دستی بسته↔تکی (StockMoveType.UNPACK) نیست: خرید یک بسته یعنی packQty عدد ورود مستقیم.
//
// ⚠️ تقسیم قیمت بسته بر packQty معمولاً رُند نمی‌شود (۳٬۵۰۰٬۰۰۰ ÷ ۱۲). این تابع خالص
// تضمین می‌کند مجموع قیمت تمام‌شدهٔ تک‌تک واحدهای یک بسته دقیقاً برابر قیمت خرید همان
// بسته بماند — باقیمانده به آخرین واحد(ها) داده می‌شود، نه گرد کردن مستقل هر واحد
// (همان الگوی «سهم آخر از تفریق» که در sponsor-split و return-split این پروژه استفاده شد).
export function computeUnitCosts(packTotalCost: number, packQty: number): number[] {
  if (!Number.isInteger(packTotalCost) || packTotalCost < 0) {
    throw new Error('computeUnitCosts: قیمت بسته باید عدد صحیح و نامنفی باشد')
  }
  if (!Number.isInteger(packQty) || packQty < 1) {
    throw new Error('computeUnitCosts: تعداد داخل بسته باید عدد صحیح و حداقل ۱ باشد')
  }

  const base = Math.floor(packTotalCost / packQty)
  const remainder = packTotalCost - base * packQty

  // اولین (packQty − remainder) واحد قیمت پایه می‌گیرند، بقیه یک تومان بیشتر —
  // جمع کل: (packQty − remainder) × base + remainder × (base + 1) = packTotalCost
  return Array.from({ length: packQty }, (_, i) => (i < packQty - remainder ? base : base + 1))
}

/** میانگین (رند‌شده) — فقط برای نمایش/کش تک‌مقداری (Product.purchasePrice)، نه برای جمع دقیق. */
export function computeRepresentativeUnitCost(packTotalCost: number, packQty: number): number {
  return Math.round(packTotalCost / packQty)
}
