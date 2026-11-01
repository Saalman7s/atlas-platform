// کارت ۰۱b — مرز خواندن مبلغ: Prisma.Decimal در پایگاه‌داده، number در برنامه.
// spec: docs/bazaar/tasks/rial/PACK.md §«۱» · §D (کل جدول) · §Inventory A
// الگو: apps/bazaar/app/api/journal-entries/shared.ts:28-61 — تنها مرز
// BigInt/Decimal موجود در این برنامه. آن فایل به string تبدیل می‌کند (درست برای
// دفتر کل که BigInt است) و به‌ازای هر route اعمال می‌شود (درست برای ۴ فیلد در یک
// ماژول). این‌جا به number تبدیل می‌شود و یک‌بار، در کلاینت، اعمال می‌شود.
import type { Prisma } from '@prisma/bazaar-client'

/**
 * بیشینهٔ ریالی که بدون از دست رفتن دقت در یک `number` جاوااسکریپت جا می‌شود:
 * ۹٬۰۰۷٬۱۹۹٬۲۵۴٬۷۴۰٬۹۹۱ ریال ≈ ۹۰۰ هزار میلیارد تومان.
 *
 * پذیرفتن همین سقف (به‌جای محاسبهٔ رشته‌ای/Decimal در سراسر برنامه) تصمیم معمار
 * است، نه یک پرسش برای ۰۴: این عدد میلیون‌ها برابر بزرگ‌ترین مبلغ موجود در سه نصب
 * واقعی امروز است (`PACK.md` §D، پاراگراف آخر).
 */
export const MAX_SAFE_RIAL = Number.MAX_SAFE_INTEGER

function decimalToSafeNumber(value: Prisma.Decimal): number {
  const n = value.toNumber()
  if (!Number.isSafeInteger(n)) {
    throw new Error(
      `مبلغ ریالی ${value.toString()} از سقف ایمن ${MAX_SAFE_RIAL.toLocaleString('en-US')} ریال بیشتر است — ` +
        'تبدیل به number رقم‌های پایین را بی‌صدا از دست می‌دهد.',
    )
  }
  return n
}

/**
 * مقدار Decimal/number یک ستون پولی را به `number` (ریال) تبدیل می‌کند.
 * `null`/`undefined` → `۰`. بالاتر از `MAX_SAFE_RIAL` throw می‌کند — گم‌شدن بی‌صدای
 * رقم‌های پایین یک مبلغ ۱۷ رقمی تنها خرابی‌ای است که هرگز دیده نمی‌شود.
 */
export function toRial(value: Prisma.Decimal | number | null | undefined): number {
  if (value === null || value === undefined) return 0
  if (typeof value === 'number') return value
  return decimalToSafeNumber(value)
}

/**
 * مثل `toRial` ولی `null` همان `null` می‌ماند — برای ستون‌هایی مثل
 * `StockMove.unitCost`/`InventoryValuationLine.unitCost`/`Shift.countedCash` که
 * «ناشناخته» معنی می‌دهند نه صفر؛ تبدیل این مقدار nullable به ۰ «بهای ناشناخته» را
 * در ارزش‌گذاری انبار به «رایگان» تبدیل می‌کرد.
 */
export function toRialOrNull(value: Prisma.Decimal | number | null | undefined): number | null {
  if (value === null || value === undefined) return null
  if (typeof value === 'number') return value
  return decimalToSafeNumber(value)
}

/**
 * نام دیگری برای `toRial`، مخصوص نتایج `_sum`/`_avg` — تا فایل‌های کارت ۰۱c به‌جای
 * یک cast، نیت را نشان بدهند.
 */
export const sumRial = toRial
