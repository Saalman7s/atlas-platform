// فاز ۱۷ گام ۳ بخش ج — قاعدهٔ قیمت فروش، پارامتری.
//
// چرا وجود دارد: تا امروز چهار عدد قاعدهٔ قیمت (ضریب، آستانه، دو پله) در
// `compute-sell-price.ts` **ثابت در کد** بودند و از یک دستهٔ مشخص درآمده بودند —
// لوازم‌التحریر تعاونی، تأییدشده با سعید ۱۴۰۵/۰۶/۰۶. آوین با محصولات سالم حاشیهٔ سود
// دیگری دارد، و حتی داخل خود آوین «سه‌شیره» با «کره» یکسان قیمت نمی‌خورد. پس این اعداد
// باید per-سازمان و per-دسته باشند، نه per-deploy.
//
// 🔴 سازگاری قهقرایی: پیش‌فرض‌ها **مو به مو** رفتار امروز را بازتولید می‌کنند. سازمانی
// که هیچ‌چیز تنظیم نکند و دسته‌ای که override نداشته باشد، دقیقاً همان عددی را می‌گیرند
// که تا دیروز می‌گرفتند. تست `compute-sell-price.test.ts` بدون یک کاراکتر تغییر پاس است.
//
// ⚠️ ضریب **درصد صحیح** است نه اعشار (۱۶۰ یعنی ۱.۶): کل بازار `Decimal(20,0)`
// **ریال** در پایگاه‌داده است (کارت ۰۱) و همچنان هیچ‌وقت `Decimal` به کامپوننت
// کلاینت نمی‌رسد — نه چون ستون‌ها `Int` بودند، بلکه چون مرز خواندن کارت ۰۱b
// (`PACK.md` §«۱») هر مقدار پولی را پیش از رسیدن به کلاینت به `number` تبدیل
// می‌کند. `160 / 100` در JS دقیقاً همان double لیترال `1.6` است، پس این
// بازنویسی حتی در سطح بیت هم رفتار را عوض نمی‌کند.

export interface SellPricingSettings {
  /** ضریب به درصد — ۱۶۰ یعنی «۱.۶ برابر بهای تمام‌شده» */
  markupPercent: number
  /** آستانه‌ای که پلهٔ گرد کردن را عوض می‌کند — روی **بهای تمام‌شده** سنجیده می‌شود */
  threshold: number
  stepBelow: number
  stepAtOrAbove: number
}

/**
 * رفتار تأییدشدهٔ ۱۴۰۵/۰۶/۰۶ — مبنای سازگاری قهقرایی.
 * هر تغییری در این چهار عدد یعنی قیمت پیشنهادی **همهٔ** نصب‌های موجود عوض می‌شود.
 *
 * ۰۴، ۱۴۰۵/۰۸/۱۰ (OQ-4 = الف): هر سه مبلغ ×۱۰ شدند تا واحد ذخیره‌سازی ریال شود —
 * `threshold` ۱۰۰٬۰۰۰ ← ۱٬۰۰۰٬۰۰۰ ریال · `stepBelow` ۵٬۰۰۰ ← ۵۰٬۰۰۰ ·
 * `stepAtOrAbove` ۱۰٬۰۰۰ ← ۱۰۰٬۰۰۰. `markupPercent` عوض نشد چون درصد است، نه مبلغ.
 * این ترکیب رفتار امروز را دقیقاً حفظ می‌کند: قیمتِ تازه به ریال دقیقاً ده‌برابر همان
 * قیمت دیروز در واحد پیشین است و پلهٔ ده‌برابرشده روی همان مرز قبلی می‌نشیند، پس قیمت
 * پیشنهادی هیچ نصبی از نظر واقعی عوض نمی‌شود.
 */
export const DEFAULT_SELL_PRICING_SETTINGS: SellPricingSettings = {
  markupPercent: 160,
  threshold: 1_000_000,
  stepBelow: 50_000,
  stepAtOrAbove: 100_000,
}

/** ستون‌های تنظیمات قیمت — یک جا تعریف شده تا select‌ها از هم درنروند (الگوی STORE_SETTINGS_SELECT) */
export const SELL_PRICING_SELECT = {
  pricingMarkupPercent: true,
  pricingThreshold: true,
  pricingStepBelow: true,
  pricingStepAtOrAbove: true,
} as const

export interface PricingColumns {
  pricingMarkupPercent: number | null
  pricingThreshold: number | null
  pricingStepBelow: number | null
  pricingStepAtOrAbove: number | null
}

/**
 * ادغام چند لایه: پیش‌فرض کد ← تنظیمات سازمان ← زنجیرهٔ نیاکان دسته (نزدیک‌ترین برنده).
 *
 * فاز ۲۷ کارت ۰۶: امضا از «یک دسته» به «زنجیرهٔ نیاکان» رفت تا با درخت بی‌عمق‌محدودیت
 * کار کند (SURVEY.md §۶ گزینهٔ B) — ولی `...layers` یک rest parameter است، پس صدازنیِ
 * امروزِ تنها صدازنندهٔ این تابع، `resolveSellPricingSettings(organization, category)`،
 * بدون تغییر کامپایل و اجرا می‌شود: `layers` فقط همان یک عضو را می‌گیرد و حلقهٔ پایین
 * دقیقاً همان دو خط «اول category، بعد organization» امروز را بازتولید می‌کند — افزایشی،
 * نه شکستن یک صدازنندهٔ موجود (`../PACK.md` §۴).
 *
 * ترتیب فراخوان‌ها «نزدیک‌ترین-اول» است (کارت‌های ۱۰/۱۲/۱۶ با `loadAncestorChain` که
 * دقیقاً همین ترتیب را می‌دهد صدا می‌زنند)؛ خودِ تابع فقط اولین مقدار غیر-`null` در
 * `layers` را می‌پذیرد، بدون آگاهی از این‌که آن ترتیب از کجا آمده.
 *
 * ⚠️ `null` و `0` عمداً یکی نیستند. روی `Category` هر چهار ستون nullable‌اند چون
 * «تعریف‌نشده» باید از «صفر» قابل تفکیک بماند: ضریب صفر یک تصمیم معتبر است (قیمت فروش
 * صفر ⟹ نیاز به ورود دستی)، ولی `null` یعنی «از لایهٔ بالاتر ارث ببر». اگر ادغام با
 * `||` نوشته می‌شد، دسته‌ای که عمداً صفر گذاشته بود بی‌صدا ضریب سازمان را می‌گرفت.
 */
export function resolveSellPricingSettings(
  organization?: Partial<PricingColumns> | null,
  ...layers: (Partial<PricingColumns> | null | undefined)[]
): SellPricingSettings {
  const pick = (key: keyof PricingColumns, fallback: number): number => {
    for (const layer of layers) {
      const fromLayer = layer?.[key]
      if (fromLayer != null) return fromLayer
    }
    const fromOrganization = organization?.[key]
    if (fromOrganization != null) return fromOrganization
    return fallback
  }

  return {
    markupPercent: pick('pricingMarkupPercent', DEFAULT_SELL_PRICING_SETTINGS.markupPercent),
    threshold: pick('pricingThreshold', DEFAULT_SELL_PRICING_SETTINGS.threshold),
    stepBelow: pick('pricingStepBelow', DEFAULT_SELL_PRICING_SETTINGS.stepBelow),
    stepAtOrAbove: pick('pricingStepAtOrAbove', DEFAULT_SELL_PRICING_SETTINGS.stepAtOrAbove),
  }
}

/**
 * ستون‌های دیگرِ ارث‌بر (فاز ۲۷ کارت ۰۶، `../PACK.md` §A3؛ Q2=الف، Q4=ب، Q10/Q15=الف) —
 * همه روی `Category` و روی `Product` (مگر چهار حساب که فقط روی `Category` نشسته‌اند).
 * برخلاف چهار ستون قیمت بالا، `Organization` ستون متناظری برای این‌ها **ندارد** — پس
 * ادغام این‌جا فقط «زنجیرهٔ نیاکان، سپس پیش‌فرض کد» است، نه سه‌لایه.
 */
export interface InheritableCategoryColumns {
  discountPercent: number | null
  taxRatePercent: number | null
  isTaxExempt: boolean | null
  minStockQty: number | null
  /** ستون `Category.isProducible` اصلاً nullable نیست (@default(true)) — توضیح کنار resolveInheritedIsProducible پایین. */
  isProducible: boolean
  salesAccountId: string | null
  cogsAccountId: string | null
  inventoryAccountId: string | null
  vatAccountId: string | null
}

function pickFromChain<K extends keyof InheritableCategoryColumns>(
  chain: (Partial<InheritableCategoryColumns> | null | undefined)[],
  key: K,
): InheritableCategoryColumns[K] | null {
  for (const layer of chain) {
    const value = layer?.[key]
    if (value != null) return value
  }
  return null
}

/** تخفیف دسته با ارث‌بری (Q2=الف) — بدون هیچ نیای مقدار‌دار، پیش‌فرض «بدون تخفیف». */
export function resolveInheritedDiscountPercent(
  ...chain: (Partial<InheritableCategoryColumns> | null | undefined)[]
): number {
  return pickFromChain(chain, 'discountPercent') ?? 0
}

/** نرخ مالیات با ارث‌بری (Q10=الف) — پیش‌فرض «بدون نرخ تعریف‌شده» یعنی ۰. */
export function resolveInheritedTaxRatePercent(
  ...chain: (Partial<InheritableCategoryColumns> | null | undefined)[]
): number {
  return pickFromChain(chain, 'taxRatePercent') ?? 0
}

/** «معاف از مالیات» با ارث‌بری (Q10=الف) — پیش‌فرض false. */
export function resolveInheritedIsTaxExempt(
  ...chain: (Partial<InheritableCategoryColumns> | null | undefined)[]
): boolean {
  return pickFromChain(chain, 'isTaxExempt') ?? false
}

/**
 * حداقل موجودی با ارث‌بری (Q15=الف) — پیش‌فرض `null` («بدون آستانه»)، نه ۰: صفر یک
 * آستانهٔ واقعی است (دقیقاً همان تلهٔ discountPercent)، در حالی که نرسیدن هیچ نیایی به
 * یک مقدار یعنی هیچ آستانه‌ای تعریف نشده، نه آستانهٔ صفر.
 */
export function resolveInheritedMinStockQty(
  ...chain: (Partial<InheritableCategoryColumns> | null | undefined)[]
): number | null {
  return pickFromChain(chain, 'minStockQty')
}

/**
 * 🔴 `Category.isProducible` برخلاف بقیهٔ ستون‌های این فایل nullable نیست —
 * `Boolean @default(true)`، ساختهٔ کارت ۰۱ (قبل از این کارت، تغییرناپذیر از این‌جا).
 * یعنی هیچ گرهٔ درخت هرگز «تعریف‌نشده» را نشان نمی‌دهد و چیزی برای بالارفتن از زنجیره
 * نیست — نزدیک‌ترین گره (ایندکس ۰ زنجیره، همیشه خودِ دسته) همیشه مقدار صریح خودش را
 * دارد. این resolver برای تقارن با بقیه و برای کارت‌های ۱۰/۱۲/۱۶ نگه داشته شده، ولی در
 * عمل یک identity روی نزدیک‌ترین گره است، نه یک fold واقعی. اگر فردا این ستون
 * nullable شود (مطابق پیشنهاد اصلی Q2)، این تابع بدون تغییر امضا به fold واقعی ارتقا
 * می‌یابد — فقط schema باید عوض شود، نه صدازنی.
 */
export function resolveInheritedIsProducible(
  ...chain: (Partial<InheritableCategoryColumns> | null | undefined)[]
): boolean {
  return chain[0]?.isProducible ?? true
}

/** چهار حساب حسابداریِ گروه با ارث‌بری (Q4=ب) — فقط روی `Category`، کالا override جدا ندارد. */
export function resolveInheritedSalesAccountId(
  ...chain: (Partial<InheritableCategoryColumns> | null | undefined)[]
): string | null {
  return pickFromChain(chain, 'salesAccountId')
}
export function resolveInheritedCogsAccountId(
  ...chain: (Partial<InheritableCategoryColumns> | null | undefined)[]
): string | null {
  return pickFromChain(chain, 'cogsAccountId')
}
export function resolveInheritedInventoryAccountId(
  ...chain: (Partial<InheritableCategoryColumns> | null | undefined)[]
): string | null {
  return pickFromChain(chain, 'inventoryAccountId')
}
export function resolveInheritedVatAccountId(
  ...chain: (Partial<InheritableCategoryColumns> | null | undefined)[]
): string | null {
  return pickFromChain(chain, 'vatAccountId')
}

/**
 * بهای تمام‌شده‌ای که قیمت فروش روی آن حساب می‌شود (سند بند ۴-۱ و ۴-۲).
 *
 * ⚠️ تا فاز ۱۷، مبنا `purchasePrice` خام بود — یعنی حمل و بسته‌بندی و ظرف و لیبل را
 * **نمی‌دید**، و برای کالای تولیدی اصلاً مبنایی وجود نداشت. `currentUnitCost` هر دو را
 * پوشش می‌دهد: `landedUnitCost` برای خریداری‌شده و `outputUnitCost` برای تولیدی، هرکدام
 * که آخرین رویداد بوده.
 *
 * ⚠️ عمداً به `purchasePrice` fallback دارد: محصولات قدیمیِ پیش از این فاز
 * `currentUnitCost` ندارند (migration فقط آن‌هایی را backfill کرد که فاکتور خرید
 * تأییدشده داشتند) و بی‌مبنا ماندنشان یعنی «نیاز به ورود دستی» برای کل کاتالوگ.
 */
export function resolveCostBasis(
  product: { currentUnitCost?: number | null; purchasePrice?: number | null } | null,
): number | null {
  return product?.currentUnitCost ?? product?.purchasePrice ?? null
}
