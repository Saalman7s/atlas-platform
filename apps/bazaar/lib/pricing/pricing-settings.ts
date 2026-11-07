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
 * ادغام سه لایه: پیش‌فرض کد ← تنظیمات سازمان ← override دسته.
 *
 * ⚠️ `null` و `0` عمداً یکی نیستند. روی `Category` هر چهار ستون nullable‌اند چون
 * «تعریف‌نشده» باید از «صفر» قابل تفکیک بماند: ضریب صفر یک تصمیم معتبر است (قیمت فروش
 * صفر ⟹ نیاز به ورود دستی)، ولی `null` یعنی «از لایهٔ بالاتر ارث ببر». اگر ادغام با
 * `||` نوشته می‌شد، دسته‌ای که عمداً صفر گذاشته بود بی‌صدا ضریب سازمان را می‌گرفت.
 */
export function resolveSellPricingSettings(
  organization?: Partial<PricingColumns> | null,
  category?: Partial<PricingColumns> | null,
): SellPricingSettings {
  const pick = (key: keyof PricingColumns, fallback: number): number => {
    const fromCategory = category?.[key]
    if (fromCategory != null) return fromCategory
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
