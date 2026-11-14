// فاز ۲۷ کارت ۱۳ — سه نشان فهرست کالا و دو شرط نمایش بخش‌های فرم، به‌شکل توابع خالص.
//
// چرا جدا از کامپوننت: شرط «این نشان دیده می‌شود یا نه» تنها چیزی است که در این کارت
// واقعاً قاعدهٔ کسب‌وکار دارد (Q15/Q31/Q34/Q35/Q11) و پذیرش کارت می‌گوید نبودن بخش
// ردیابی و دو نشان ردیابی را باید با تست شرط ثابت کرد، نه با مرورگر. پس شرط‌ها این‌جا
// تست می‌شوند و کامپوننت فقط صداشان می‌زند.
import type { ItemType, TracingMode } from '../types'

// ── Q15 — کمبود موجودی ───────────────────────────────────────────────────────

export interface MinStockBadgeInput {
  trackInventory: boolean
  stockQty: number | null
  /** `minStockQty ?? inherited.minStockQty` — از GET /api/products (کارت ۱۲) */
  effectiveMinStockQty: number | null
}

/**
 * Q15=الف — «کمبود موجودی» یعنی `stockQty < effectiveMinStockQty` و نه چیز دیگر.
 *
 * سه حالتی که عمداً نشان **نمی‌دهند**:
 * - `effectiveMinStockQty === null`: نه کالا نه هیچ گروهی بالادستش حداقل موجودی نگفته
 *   ⟹ هیچ آستانه‌ای وجود ندارد که ازش کمتر باشیم. (اگر این‌جا ۰ فرض می‌کردیم، هر
 *   کالای صفرشده‌ای در کل نرم‌افزار یک‌شبه نشان قرمز می‌گرفت — همان تلهٔ «۰ یا ارثی»
 *   پک §۱-الف، این‌بار در سمت نمایش.)
 * - `stockQty === null`: مقدار موجودی نامعلوم است، نه کم.
 * - `trackInventory === false`: موجودیِ این کالا شمرده نمی‌شود (و خدمت هم همین است،
 *   چون کارت ۱۲ برای `SERVICE` مقدار `trackInventory` را false می‌کند).
 *
 * مرز `<` است نه `<=`: روی خودِ حداقل موجودی «کمبود» نیست.
 */
export function isBelowMinStock({
  trackInventory,
  stockQty,
  effectiveMinStockQty,
}: MinStockBadgeInput): boolean {
  if (!trackInventory) return false
  if (stockQty === null || effectiveMinStockQty === null) return false
  return stockQty < effectiveMinStockQty
}

// ── Q31/Q34 — دو نشان ردیابی ─────────────────────────────────────────────────

/**
 * Q31=الف — «نزدیک انقضا». شمارش را سرور با `Organization.expiryWarnDays` و
 * `lib/tracking/expiry.ts` حساب می‌کند؛ این‌جا فقط «روشن بودن کلید سازمان و بیشتر از
 * صفر بودن شمارش» بررسی می‌شود. `undefined` یعنی GET هنوز این عدد را نمی‌فرستد.
 */
export function showNearExpiryBadge(
  featureTracing: boolean,
  nearExpiryBatchCount: number | null | undefined,
): boolean {
  if (!featureTracing) return false
  return (nearExpiryBatchCount ?? 0) > 0
}

/** Q34=الف — «پارتی نامعلوم: N». همان قاعده؛ N روی نشان نوشته می‌شود. */
export function showUnknownBatchBadge(
  featureTracing: boolean,
  unknownBatchCount: number | null | undefined,
): boolean {
  if (!featureTracing) return false
  return (unknownBatchCount ?? 0) > 0
}

// ── Q35/Q11 — شرط نمایش بخش‌های فرم ──────────────────────────────────────────

/**
 * Q35=الف — کل بخش «ردیابی» (حالت ردیابی + مدت ماندگاری) وقتی کلید سازمان خاموش است
 * **در DOM نیست**، نه اینکه disable باشد. Q11=ب — خدمت هم ردیابی ندارد.
 */
export function showTracingSection({
  featureTracing,
  type,
}: {
  featureTracing: boolean
  type: ItemType
}): boolean {
  return featureTracing && type !== 'SERVICE'
}

/** Q11=ب — خدمت نه موجودی دارد، نه بارکد، نه مدت ماندگاری. */
export function showInventorySection(type: ItemType): boolean {
  return type !== 'SERVICE'
}

// ── برچسب‌ها ─────────────────────────────────────────────────────────────────

export const ITEM_TYPE_LABEL: Record<ItemType, string> = {
  GOOD: 'کالا',
  SERVICE: 'خدمت',
}

export const TRACING_MODE_LABEL: Record<TracingMode, string> = {
  NONE: 'بدون ردیابی',
  BATCH: 'پارتی (بچ)',
  SERIAL: 'سریال',
}
