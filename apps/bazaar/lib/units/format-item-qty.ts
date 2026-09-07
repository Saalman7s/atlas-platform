// فیچر «واحد واقعی اندازه‌گیری» — نمایش مقدار یک قلم (فاکتور خرید/تولید/کاردکس/فهرست).
//
// `unitCode` ست‌شده ⟹ تبدیل واقعی + برچسب کاتالوگ («۱۴٫۲۳۵ کیلوگرم»).
// `unitCode` نال (۲۱۰ محصول قهقرایی امروز) ⟹ همان رفتار قدیمی، بدون هیچ تبدیلی: عدد
// خام + برچسب آزاد `Product.unit` («۵۱ بسته») — نه «۵۱ عدد»ی که `getUnit(null)` می‌دهد،
// چون آن برچسب برای کالاهایی که واحد آزاد معنادار دارند («بسته»، «جلد») گمراه‌کننده است.
import { formatQty } from './catalog'

export function formatItemQty(
  qty: number,
  unitCode: string | null | undefined,
  legacyUnit: string | null | undefined,
): string {
  if (unitCode) return formatQty(qty, unitCode)
  const numberPart = qty.toLocaleString('fa-IR')
  return legacyUnit ? `${numberPart} ${legacyUnit}` : numberPart
}
