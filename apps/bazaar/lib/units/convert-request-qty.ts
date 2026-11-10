// فیچر «واحد واقعی اندازه‌گیری» — تبدیل مقدار نمایشیِ ورودی کاربر (اعشاری، در واحد
// نمایش خودِ محصول) به مقدار پایهٔ صحیح که در دیتابیس ذخیره می‌شود.
//
// یک‌جا تعریف شده تا فاکتور خرید، سند تولید و فرمول هرکدام یک نسخهٔ کمی‌فرق‌کننده از
// همین سه خط را ننویسند — دقیقاً همان کلاس ریسکی که `lib/production/build-inputs.ts`
// دربارهٔ سه‌کپی‌شدنِ اسنپ‌شات بها هشدار داده.
import { getUnit, toBaseQty, validateQtyPrecision } from './catalog'
import type { UnitMap } from './types'

export type QtyConversion =
  | { ok: true; qtyBase: number; factor: number }
  // فاز ۲۷ کارت ۰۸ — `reason` اضافه شد تا صدازننده بتواند «رقم اعشار بیش از حد»
  // (Q26: فقط خرید/تولید، نه صندوق) را از «مقدار نامعتبر» جدا کند؛ `error` هم‌چنان
  // هست و همان پیام فارسی قبلی را می‌دهد — صدازنندهٔ قدیمی که فقط `.ok`/`.error` را
  // می‌خواند بدون هیچ تغییری درست کار می‌کند.
  | { ok: false; reason: 'invalidQty' | 'precision'; error: string }

/**
 * `displayQty` مقداری است که کاربر روی کاغذ می‌بیند (۱۴٫۲۳۵ کیلوگرم)، نسبت به واحد
 * نمایش خودِ محصول (`unitRef`). خروجی `qtyBase` همان چیزی است که ستون `Int` ذخیره
 * می‌کند؛ `factor` برای محاسبهٔ مبلغ لازم است چون `unitPrice` به‌ازای واحد نمایش است.
 * `map` دادی ⟹ دقت و ضریب از ردیف `Unit` سازمان می‌آید؛ ندادی ⟹ کاتالوگ ثابت قهقرایی.
 */
export function convertDisplayQty(
  displayQty: number,
  unitRef: string | null | undefined,
  map?: UnitMap,
): QtyConversion {
  if (!(displayQty > 0)) return { ok: false, reason: 'invalidQty', error: 'مقدار باید بزرگ‌تر از صفر باشد' }

  const precisionError = validateQtyPrecision(displayQty, unitRef, map)
  if (precisionError) return { ok: false, reason: 'precision', error: precisionError }

  const factor = getUnit(unitRef, map).factor
  const qtyBase = toBaseQty(displayQty, unitRef, map)
  if (qtyBase <= 0) return { ok: false, reason: 'invalidQty', error: 'مقدار باید بزرگ‌تر از صفر باشد' }

  return { ok: true, qtyBase, factor }
}
