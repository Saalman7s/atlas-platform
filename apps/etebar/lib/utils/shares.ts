/** قیمت هر سهم (ریال) — منبع واحد، در هیچ جای دیگری هاردکد نشود */
export const SHARE_UNIT_PRICE_RIAL = 1_000_000 // ۱۰۰ هزار تومان
export const SHARE_ABSOLUTE_MAX = 20

/**
 * سقف مجاز خرید سهم: سهام فعلی ضربدر ۲، حداکثر تا ۲۰ سهم مطلق.
 * نکته: برای سهام صفر همیشه صفر می‌شود (فرض: تخصیص اولیه توسط مدیر انجام می‌شود).
 */
export function getMaxPurchasableShares(currentShares: number): number {
  const maxAllowedTotal = Math.min(currentShares * 2, SHARE_ABSOLUTE_MAX)
  return Math.max(0, maxAllowedTotal - currentShares)
}
