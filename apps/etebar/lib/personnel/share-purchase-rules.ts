/**
 * قواعد خالص خرید سهم (سند SHAREHOLDER_REGISTER.md §۴) — تنها منبع برای
 * `POST /api/shares/purchase`، `payment-callback`، `GET /api/shares/me` و UI.
 */

export type PurchaseQuantityRule =
  | { kind: 'BLOCKED' }
  | { kind: 'EXACT'; quantity: number }
  | { kind: 'RANGE'; min: 1; max: number }

/** مقدار مجاز به‌ازای هر باشنده به `remaining` تبدیل می‌شود — برای نمایش (پیشرفت/پیل) بدون توجه به kind */
export function remainingPurchasable(rule: PurchaseQuantityRule): number {
  if (rule.kind === 'BLOCKED') return 0
  return rule.kind === 'EXACT' ? rule.quantity : rule.max
}

/**
 * قاعدهٔ خرید بعدی:
 * - `hasOpenPurchase` (خرید `PENDING`/`AWAITING_APPROVAL`/`REJECTED` موجود) → `BLOCKED`
 * - `current >= maxQuantity` → `BLOCKED`
 * - `current < minQuantity` → `EXACT` دقیقاً `minQuantity − current` (خرید اجباری، مثل امروز)
 * - وگرنه (`minQuantity <= current < maxQuantity`) → `RANGE` آزاد از ۱ تا `maxQuantity − current`
 *
 * با `minQuantity === maxQuantity` (پیش‌فرض هر دو ۲۰) دقیقاً رفتار قدیم بازتولید می‌شود.
 */
export function purchaseQuantityRule(
  current: number,
  hasOpenPurchase: boolean,
  limits: { minQuantity: number; maxQuantity: number },
): PurchaseQuantityRule {
  if (hasOpenPurchase) return { kind: 'BLOCKED' }
  const { minQuantity, maxQuantity } = limits
  if (current >= maxQuantity) return { kind: 'BLOCKED' }
  if (current < minQuantity) return { kind: 'EXACT', quantity: minQuantity - current }
  return { kind: 'RANGE', min: 1, max: maxQuantity - current }
}
