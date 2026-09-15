/**
 * قواعد خالص خرید سهم (سند SHAREHOLDER_REGISTER.md §۴) — تنها منبع برای
 * `POST /api/shares/purchase`، `payment-callback`، `GET /api/shares/me` و UI.
 */
import { SHARE_ABSOLUTE_MAX } from '../utils/shares'

/**
 * مقدار مجاز برای خرید بعدی:
 * - `hasOpenPurchase` (خرید `PENDING` یا `AWAITING_APPROVAL` موجود) → `null` (خرید جدید مجاز نیست)
 * - `current >= 20` → `null`
 * - وگرنه دقیقاً `20 − current`
 *
 * سرور فقط `quantity === requiredPurchaseQuantity(...)` را می‌پذیرد — نه هر عددی کمتر یا مساوی.
 */
export function requiredPurchaseQuantity(current: number, hasOpenPurchase: boolean): number | null {
  if (hasOpenPurchase) return null
  if (current >= SHARE_ABSOLUTE_MAX) return null
  return SHARE_ABSOLUTE_MAX - current
}
