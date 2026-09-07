// فیچر «واحد واقعی اندازه‌گیری» — تبدیل مقدار نمایشیِ ورودی کاربر (اعشاری، در واحد
// نمایش خودِ محصول) به مقدار پایهٔ صحیح که در دیتابیس ذخیره می‌شود.
//
// یک‌جا تعریف شده تا فاکتور خرید، سند تولید و فرمول هرکدام یک نسخهٔ کمی‌فرق‌کننده از
// همین سه خط را ننویسند — دقیقاً همان کلاس ریسکی که `lib/production/build-inputs.ts`
// دربارهٔ سه‌کپی‌شدنِ اسنپ‌شات بها هشدار داده.
import { getUnit, toBaseQty, validateQtyPrecision } from './catalog'

export type QtyConversion =
  | { ok: true; qtyBase: number; factor: number }
  | { ok: false; error: string }

/**
 * `displayQty` مقداری است که کاربر روی کاغذ می‌بیند (۱۴٫۲۳۵ کیلوگرم)، نسبت به واحد
 * نمایش خودِ محصول (`unitCode`). خروجی `qtyBase` همان چیزی است که ستون `Int` ذخیره
 * می‌کند؛ `factor` برای محاسبهٔ مبلغ لازم است چون `unitPrice` به‌ازای واحد نمایش است.
 */
export function convertDisplayQty(displayQty: number, unitCode: string | null | undefined): QtyConversion {
  if (!(displayQty > 0)) return { ok: false, error: 'مقدار باید بزرگ‌تر از صفر باشد' }

  const precisionError = validateQtyPrecision(displayQty, unitCode)
  if (precisionError) return { ok: false, error: precisionError }

  const factor = getUnit(unitCode).factor
  const qtyBase = toBaseQty(displayQty, unitCode)
  if (qtyBase <= 0) return { ok: false, error: 'مقدار باید بزرگ‌تر از صفر باشد' }

  return { ok: true, qtyBase, factor }
}
