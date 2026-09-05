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
 * ─── بازده خروجی (افزودهٔ ۱۴۰۵/۰۶/۱۵، سعید) ─────────────────────────────────────
 *
 * «گاهی یک محصول که بسته‌بندی می‌شود، آخرش کم می‌آید.»
 *
 * ⚠️ این محاسبه هیچ اثری بر **بها** ندارد و نباید داشته باشد. خروجی واقعی کل بهای
 * ورودی‌ها را جذب می‌کند و بهای واحد خودبه‌خود بالا می‌رود — همان افت وزنی. مسئله فقط
 * **دیده‌شدن** است: بدون این، دستهٔ تولیدی با ۹۵٪ بازده از دستهٔ ۶۰٪ قابل تشخیص نیست.
 *
 * 🔴 هیچ‌کدام از این اعداد ذخیره **نمی‌شوند** — همیشه از `expectedOutputQty` و
 * `outputQty` مشتق می‌شوند. دو منبع حقیقت برای یک عدد همان تله‌ای است که در `stockQty`
 * یک بار خورده‌ایم.
 */
export interface OutputYieldResult {
  /** `expectedOutputQty − outputQty` — مثبت یعنی کمتر از انتظار درآمد */
  varianceQty: number | null
  /** `outputQty ÷ expectedOutputQty × 100`، گرد به یک رقم اعشار */
  yieldPercent: number | null
}

/** آستانهٔ هشدار انحراف خروجی — درصد. هشدار می‌دهد، ولی **بلاک نمی‌کند**. */
export const OUTPUT_VARIANCE_WARN_PERCENT = 10

export function computeOutputYield(
  outputQty: number,
  expectedOutputQty: number | null | undefined,
): OutputYieldResult {
  // `null` یعنی «انتظار نامعلوم» — نه صفر، و نه «انحراف صفر». اگر این دو یکی گرفته
  // شوند، هر تولیدی که کاربر انتظارش را ننوشته «۱۰۰٪ بازده» نشان می‌داد.
  if (expectedOutputQty == null || expectedOutputQty <= 0) {
    return { varianceQty: null, yieldPercent: null }
  }
  return {
    varianceQty: expectedOutputQty - outputQty,
    yieldPercent: Math.round((outputQty / expectedOutputQty) * 1000) / 10,
  }
}

/**
 * مقدار خروجی مورد انتظار از روی فرمول، **مقیاس‌خورده با ورودی‌های واقعی**.
 *
 * اگر فرمول می‌گوید «۱۰۰ کیلو کره ⟹ ۷۰ کیلو روغن» و کاربر ۵۰ کیلو مصرف کرده، انتظار
 * ۳۵ کیلوست. نسبت از **کم‌ترین** نسبت ورودی‌ها گرفته می‌شود (محدودکننده)، نه میانگین:
 * اگر یکی از سه ماده نصف فرمول ریخته شده، خروجی هم حداکثر نصف درمی‌آید.
 *
 * ⚠️ فقط **پیش‌فرض فرم** را پر می‌کند و قابل ویرایش است — فرمول تخمین است نه حقیقت.
 */
export function expectedOutputFromRecipe(
  recipe: { outputQty: number; inputs: Array<{ productId: string; qty: number }> },
  actualInputs: Array<{ productId: string; qty: number }>,
): number | null {
  if (recipe.outputQty <= 0 || recipe.inputs.length === 0) return null

  const actualByProduct = new Map(actualInputs.map((i) => [i.productId, i.qty]))
  let minRatio: number | null = null

  for (const recipeInput of recipe.inputs) {
    if (recipeInput.qty <= 0) continue
    const actual = actualByProduct.get(recipeInput.productId)
    // مادهٔ فرمول که اصلاً مصرف نشده: نسبت صفر است، نه «نادیده بگیر»
    const ratio = (actual ?? 0) / recipeInput.qty
    if (minRatio === null || ratio < minRatio) minRatio = ratio
  }

  if (minRatio === null || minRatio <= 0) return null
  return Math.round(recipe.outputQty * minRatio)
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
