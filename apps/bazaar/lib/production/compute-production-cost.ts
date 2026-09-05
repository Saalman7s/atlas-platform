// فاز ۱۷ گام ۳ (سند بند ۴-۲): بهای تمام‌شدهٔ کالای تولیدی/بسته‌بندی‌شده.
//
//     outputUnitCost = ( Σ ProductionInput.amount + Σ ردیف‌های هزینهٔ این سند ) ÷ outputQty
//
// ⚠️ فیلد تکیِ `conversionCost` که سند بند ۳-۳ داشت **ساخته نشد**. سعید صراحتاً چند ردیف
// هزینهٔ جدا خواست — اجرت تولید · هزینهٔ بسته‌بندی · هزینهٔ ظرف · هزینهٔ لیبل، به‌علاوهٔ
// هر ردیف دلخواه. آن ردیف‌ها ExpenseDocهای متعلق به همین سندند و از راه
// `ExpenseAllocation.productionOrderId` وارد `expenseTotal` می‌شوند. نگه‌داشتن هر دو یعنی
// ریسک دوباره‌شماری در بها، که خودِ سند صریحاً هشدارش را داده.
//
// **افت وزنی خودبه‌خود حل می‌شود** و هیچ فیلد «افت» این‌جا نیست: ۱۰۰ کیلو کره که ۷۰ کیلو
// روغن زرد بدهد یعنی همان ۷۰ کیلو کل بهای ۱۰۰ کیلو را جذب می‌کند. نسبت خروجی به ورودی
// خودش افت است.

export interface ProductionCostInput {
  qty: number
  unitCost: number
}

export interface ProductionCostResult {
  /** Σ (qty × unitCost) همهٔ ورودی‌ها */
  inputsTotal: number
  /** Σ ردیف‌های هزینهٔ این سند — همان‌طور که پاس داده شد */
  expenseTotal: number
  /**
   * 🔴 عدد **دقیق و ممیزی‌پذیر**: `inputsTotal + expenseTotal`.
   *
   * تصمیم سعید ۱۴۰۵/۰۶/۱۵: چون `outputUnitCost` یک `Int` تومان است و کل بها معمولاً بر
   * `outputQty` بخش‌پذیر نیست، `outputUnitCost × outputQty` **نمی‌تواند** همیشه برابر کل
   * باشد — کل ۱۰۰۱ با خروجی ۳ می‌شود ۳۳۴×۳ = ۱۰۰۲. همان مسئله‌ای که انحراف ۶ سند برای
   * `landedUnitCost` پذیرفت و همان‌جا هم راه‌حلش «عدد دقیق را جدا ذخیره کن» بود.
   *
   * پس ناوردای واقعی روی این عدد است، نه روی ضرب:
   *     totalCost === Σ ProductionInput.amount + Σ ExpenseAllocation.amount
   */
  totalCost: number
  /**
   * `Math.round(totalCost ÷ outputQty)` — برای نمایش و `unitCost` حرکت انبار.
   *
   * ⚠️ برخلاف `splitProportional`، این تقسیم مانده‌دار **نیست و نمی‌تواند باشد**: خروجی
   * یک عدد واحد است و جایی برای گذاشتن باقی‌مانده ندارد. گرد به نزدیک‌ترین تومان (نه رو
   * به پایین) تا خطا در بدترین حالت نصف شود.
   */
  outputUnitCost: number
  /** اختلاف گرد کردن: `outputUnitCost × outputQty − totalCost`. برای نمایش شفاف در UI. */
  roundingDelta: number
}

export function computeProductionCost(
  inputs: ProductionCostInput[],
  expenseTotal: number,
  outputQty: number,
): ProductionCostResult {
  const inputsTotal = inputs.reduce((sum, i) => sum + i.qty * i.unitCost, 0)
  const totalCost = inputsTotal + expenseTotal

  // outputQty صفر یا منفی یک خطای داده است و باید در لایهٔ اعتبارسنجی گرفته شود؛ این‌جا
  // فقط تقسیم بر صفر را نمی‌کنیم تا NaN وارد ستون Int دیتابیس نشود.
  const outputUnitCost = outputQty > 0 ? Math.round(totalCost / outputQty) : 0

  return {
    inputsTotal,
    expenseTotal,
    totalCost,
    outputUnitCost,
    roundingDelta: outputUnitCost * outputQty - totalCost,
  }
}

/** `qty × unitCost` — یک جا تعریف شده تا ستون ذخیره‌شدهٔ `amount` با محاسبه از هم درنرود. */
export function productionInputAmount(qty: number, unitCost: number): number {
  return qty * unitCost
}

/**
 * کمبود ورودی (تصمیم سعید: بلاک نکن، ثبت کن).
 *
 * تولید با موجودی ناکافی **مجاز** است — سازگار با تصمیم تثبیت‌شدهٔ بازار که فروش هم
 * به‌خاطر موجودی بلاک نمی‌شود. ولی همان لحظه ثبت می‌شود، وگرنه بعداً قابل بازسازی نیست.
 *
 * `null` برای `stockQty` یعنی کالا `trackInventory` ندارد و موجودی برایش معنا نمی‌دهد —
 * **نه** اینکه موجودی صفر بوده. این دو را یکی گرفتن یعنی هر بسته‌بندیِ استفاده‌کننده از
 * یک کالای بدون ردیابی، الکی کمبود ثبت می‌کرد و دفتر مغایرت فاز ۱۹ پر از نویز می‌شد.
 */
export function computeShortage(consumedQty: number, stockQty: number | null): number {
  if (stockQty == null) return 0
  return Math.max(0, consumedQty - stockQty)
}
