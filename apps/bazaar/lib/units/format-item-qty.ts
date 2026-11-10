// فیچر «واحد واقعی اندازه‌گیری» — نمایش مقدار یک قلم (فاکتور خرید/تولید/کاردکس/فهرست).
//
// `unitCode` ست‌شده ⟹ تبدیل واقعی + برچسب کاتالوگ («۱۴٫۲۳۵ کیلوگرم»).
// `unitCode` نال (۲۱۰ محصول قهقرایی امروز) ⟹ همان رفتار قدیمی، بدون هیچ تبدیلی: عدد
// خام + برچسب آزاد `Product.unit` («۵۱ بسته») — نه «۵۱ عدد»ی که `getUnit(null)` می‌دهد،
// چون آن برچسب برای کالاهایی که واحد آزاد معنادار دارند («بسته»، «جلد») گمراه‌کننده است.
import { formatQty } from './catalog'
import type { UnitMap } from './types'

// فاز ۲۷ کارت ۰۸ — `map` اختیاری و آخرین آرگومان است تا کارت‌های ۱۲/۱۳/۱۹/۲۰/۲۲/۲۳
// هر کدام وقتی خودشان نقشهٔ سازمان را سر دستند آن را پاس بدهند؛ نبودش دقیقاً همین
// رفتار امروز را می‌دهد. نبود `unitCode`/`unitId` هم‌چنان یعنی شاخهٔ دوم (برچسب آزاد).
export function formatItemQty(
  qty: number,
  unitRef: string | null | undefined,
  legacyUnit: string | null | undefined,
  map?: UnitMap,
): string {
  if (unitRef) return formatQty(qty, unitRef, map)
  const numberPart = qty.toLocaleString('fa-IR')
  return legacyUnit ? `${numberPart} ${legacyUnit}` : numberPart
}
