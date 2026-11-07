import type { Product } from '@/lib/db'
// کارت ۰۱c — `Product.price` در تایپ خام Prisma (`@prisma/bazaar-client`) هنوز
// `Decimal | null` است؛ مرز خواندن db.ts آن را به `number | null` تبدیل می‌کند، پس
// هر فراخوان واقعی (و هر mock تست) همین الان `number` می‌دهد، نه `Decimal`.
import {
  DEFAULT_SELL_PRICING_SETTINGS,
  type SellPricingSettings,
} from './pricing-settings'

/**
 * قاعدهٔ قیمت‌گذاری فروش (تأییدشده با سعید، ۱۴۰۵/۰۶/۰۶ — دستهٔ «لوازم‌التحریر»).
 *
 *   قیمت پیشنهادی = گردکردن به پایینِ (بهای تمام‌شده × ضریب)
 *   واحد گردکردن:  بهای تمام‌شده < آستانه → پلهٔ پایین
 *                  بهای تمام‌شده ≥ آستانه → پلهٔ بالا
 *
 * ⚠️ آستانه روی **بهای تمام‌شده** سنجیده می‌شود، نه قیمت فروش. این با داده‌های واقعی
 * راستی‌آزمایی شد: «دفترچه مدیر» با خرید ۷۸۸٬۰۰۰ (زیر آستانه) قیمت فروشش ۱٬۲۵۰٬۰۰۰ شد
 * (گرد ۵۰ هزار) با اینکه خودِ قیمت فروش بالای ۱٬۰۰۰٬۰۰۰ بود. (مقادیر ×۱۰، OQ-4.)
 *
 * ⚠️ همهٔ ورودی/خروجی‌ها **ریال**‌اند (واحد ذخیره‌سازی، کارت ۰۱ — `PACK.md` §«۱»).
 * فاکتور فروشنده هم از همان لحظهٔ parse به بعد ریال است؛ تبدیل واحد (اگر فایل اصلی به
 * واحد پیشین — یعنی یک‌دهم ریال — باشد) پیش از رسیدن به این تابع و یک‌بار، در لایهٔ
 * import انجام می‌شود — کارت ۱۴. ۰۴، ۱۴۰۵/۰۸/۱۰ (OQ-4).
 *
 * ⚠️ این عدد فقط **پیشنهاد** است، نه تصمیم نهایی. کاربر در پیش‌نمایش import و بعداً در
 * فهرست محصولات می‌تواند تغییرش دهد؛ قیمت ویرایش‌شده همان است که ذخیره می‌شود.
 * نمونهٔ واقعی: «دفتر ۵۰ طلقی سیمرغ» که فرمول ۱٬۲۵۰٬۰۰۰ می‌داد ولی عمداً ۱٬۲۸۰٬۰۰۰ ثبت شد.
 *
 * ─── فاز ۱۷ گام ۳ بخش ج ─────────────────────────────────────────────────────
 * چهار عدد قاعده از کد به تنظیمات سطح سازمان (+ override دسته) رفتند —
 * `lib/pricing/pricing-settings.ts`. سه تغییر معنایی، هر سه با حفظ رفتار پیش‌فرض:
 *
 *   ۱. پارامتر سوم `settings` اختیاری است و نبودنش یعنی «همان اعداد دیروز».
 *   ۲. نام پارامتر اول از `purchasePriceToman` به `costBasisToman` عوض شد چون مبنا
 *      دیگر قیمت خرید خام نیست، **بهای تمام‌شده** است (`landedUnitCost` برای
 *      خریداری‌شده، `outputUnitCost` برای تولیدی). صدازننده تصمیم می‌گیرد چه بفرستد؛
 *      این تابع فقط عدد را می‌گیرد.
 *   ۳. ضریب درصد صحیح شد. `markupPercent / 100` با ۱۶۰ **دقیقاً** همان double
 *      لیترال `1.6` است، پس خروجی حتی در سطح بیت هم عوض نمی‌شود.
 */

/**
 * ⚠️ نگه داشته شده‌اند تا هر صدازنندهٔ قدیمی نشکند، ولی **منبع حقیقت نیستند** —
 * `DEFAULT_SELL_PRICING_SETTINGS` است. مقدارشان از همان‌جا مشتق می‌شود تا نتوانند
 * از هم دربروند.
 */
export const MARKUP = DEFAULT_SELL_PRICING_SETTINGS.markupPercent / 100
export const LOW_PRICE_THRESHOLD = DEFAULT_SELL_PRICING_SETTINGS.threshold
export const STEP_BELOW_THRESHOLD = DEFAULT_SELL_PRICING_SETTINGS.stepBelow
export const STEP_AT_OR_ABOVE_THRESHOLD = DEFAULT_SELL_PRICING_SETTINGS.stepAtOrAbove

export type SellPriceSource = 'formula' | 'existing'

export interface ComputeSellPriceResult {
  /** قیمت فروش پیشنهادی به ریال — همیشه قابل ویرایش توسط کاربر */
  sellPrice: number | null
  /** از کجا آمده: فرمول، یا قیمت فعلیِ همان کالا در سیستم */
  source: SellPriceSource
  /** true وقتی پیشنهادی تولید نشد و کاربر حتماً باید دستی وارد کند */
  needsReview: boolean
}

/** گردکردن به پایین تا واحد مناسب، بر اساس بهای تمام‌شده */
export function roundSellPrice(
  rawPrice: number,
  costBasisToman: number,
  settings: SellPricingSettings = DEFAULT_SELL_PRICING_SETTINGS,
): number {
  const step = costBasisToman < settings.threshold ? settings.stepBelow : settings.stepAtOrAbove
  // پلهٔ صفر/منفی یعنی «گرد نکن». بدون این چک `Math.floor(x / 0)` مقدار Infinity
  // می‌داد و قیمت پیشنهادی NaN می‌شد — یک عدد تنظیماتیِ اشتباه نباید صفحه را بشکند.
  if (!Number.isFinite(step) || step <= 0) return Math.floor(rawPrice)
  return Math.floor(rawPrice / step) * step
}

export function computeSellPrice(
  costBasisToman: number,
  product: (Pick<Product, 'id'> & { price: number | null }) | null,
  settings: SellPricingSettings = DEFAULT_SELL_PRICING_SETTINGS,
): ComputeSellPriceResult {
  // کالای تکراری که قیمت فروشش قبلاً (احتمالاً دستی) تعیین شده: همان پیشنهاد شود.
  // بازمحاسبهٔ فرمول اینجا، تصحیح دستی کاربر را بی‌صدا از بین می‌برد.
  //
  // ⚠️ فاز ۱۷: این چک عمداً **پیش از** هر چیز دیگری است، از جمله پیش از خواندن
  // تنظیمات. یعنی عوض‌کردن ضریب سازمان قیمت‌های دستیِ ثبت‌شده را بازنویسی نمی‌کند —
  // «دفتر ۵۰ طلقی سیمرغ» با ۱۲۸٬۰۰۰ سر جایش می‌ماند.
  if (product?.price != null) {
    return { sellPrice: product.price, source: 'existing', needsReview: false }
  }

  if (!Number.isFinite(costBasisToman) || costBasisToman <= 0) {
    return { sellPrice: null, source: 'formula', needsReview: true }
  }

  const raw = costBasisToman * (settings.markupPercent / 100)
  const rounded = roundSellPrice(raw, costBasisToman, settings)

  // گردکردن به پایین می‌تواند رقم‌های خیلی خرد را به صفر برساند
  if (rounded <= 0) return { sellPrice: null, source: 'formula', needsReview: true }

  return { sellPrice: rounded, source: 'formula', needsReview: false }
}
