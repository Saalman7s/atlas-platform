import type { Product } from '@/lib/db'

/**
 * قاعدهٔ قیمت‌گذاری فروش — دستهٔ «لوازم‌التحریر» (تأییدشده با سعید، ۱۴۰۵/۰۶/۰۶).
 *
 *   قیمت پیشنهادی = گردکردن به پایینِ (قیمت خرید × ۱.۶)
 *   واحد گردکردن:  خرید < ۱۰۰٬۰۰۰ تومان → ۵٬۰۰۰ تومان
 *                  خرید ≥ ۱۰۰٬۰۰۰ تومان → ۱۰٬۰۰۰ تومان
 *
 * ⚠️ آستانه روی **قیمت خرید** سنجیده می‌شود، نه قیمت فروش. این با داده‌های واقعی
 * راستی‌آزمایی شد: «دفترچه مدیر» با خرید ۷۸٬۸۰۰ (زیر آستانه) قیمت فروشش ۱۲۵٬۰۰۰ شد
 * (گرد ۵ هزار) با اینکه خودِ قیمت فروش بالای ۱۰۰٬۰۰۰ بود.
 *
 * ⚠️ همهٔ ورودی/خروجی‌ها **تومان**‌اند. فاکتور فروشنده به **ریال** است و باید پیش از
 * رسیدن به این تابع بر ۱۰ تقسیم شده باشد.
 *
 * ⚠️ این عدد فقط **پیشنهاد** است، نه تصمیم نهایی. کاربر در پیش‌نمایش import و بعداً در
 * فهرست محصولات می‌تواند تغییرش دهد؛ قیمت ویرایش‌شده همان است که ذخیره می‌شود.
 * نمونهٔ واقعی: «دفتر ۵۰ طلقی سیمرغ» که فرمول ۱۲۵٬۰۰۰ می‌داد ولی عمداً ۱۲۸٬۰۰۰ ثبت شد.
 */

export const MARKUP = 1.6
export const LOW_PRICE_THRESHOLD = 100_000
export const STEP_BELOW_THRESHOLD = 5_000
export const STEP_AT_OR_ABOVE_THRESHOLD = 10_000

export type SellPriceSource = 'formula' | 'existing'

export interface ComputeSellPriceResult {
  /** قیمت فروش پیشنهادی به تومان — همیشه قابل ویرایش توسط کاربر */
  sellPrice: number | null
  /** از کجا آمده: فرمول، یا قیمت فعلیِ همان کالا در سیستم */
  source: SellPriceSource
  /** true وقتی پیشنهادی تولید نشد و کاربر حتماً باید دستی وارد کند */
  needsReview: boolean
}

/** گردکردن به پایین تا واحد مناسب، بر اساس قیمت خرید */
export function roundSellPrice(rawPrice: number, purchasePriceToman: number): number {
  const step =
    purchasePriceToman < LOW_PRICE_THRESHOLD ? STEP_BELOW_THRESHOLD : STEP_AT_OR_ABOVE_THRESHOLD
  return Math.floor(rawPrice / step) * step
}

export function computeSellPrice(
  purchasePriceToman: number,
  product: Pick<Product, 'id' | 'price'> | null,
  _settings?: Record<string, unknown>
): ComputeSellPriceResult {
  // کالای تکراری که قیمت فروشش قبلاً (احتمالاً دستی) تعیین شده: همان پیشنهاد شود.
  // بازمحاسبهٔ فرمول اینجا، تصحیح دستی کاربر را بی‌صدا از بین می‌برد.
  if (product?.price != null) {
    return { sellPrice: product.price, source: 'existing', needsReview: false }
  }

  if (!Number.isFinite(purchasePriceToman) || purchasePriceToman <= 0) {
    return { sellPrice: null, source: 'formula', needsReview: true }
  }

  const raw = purchasePriceToman * MARKUP
  const rounded = roundSellPrice(raw, purchasePriceToman)

  // گردکردن به پایین می‌تواند رقم‌های خیلی خرد را به صفر برساند
  if (rounded <= 0) return { sellPrice: null, source: 'formula', needsReview: true }

  return { sellPrice: rounded, source: 'formula', needsReview: false }
}
