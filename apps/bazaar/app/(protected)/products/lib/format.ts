// کارت ۰۳ ریال — منطق این فایل به lib/money/display.ts منتقل شد. این دو تابع فقط
// wrapperِ سازگاری قدیمی‌اند، همیشه بسته به نمایش **ریال** (نه خواننده‌ی تنظیمات) —
// چون داده‌ی ذخیره‌شده از کارت ۰۲ به بعد واقعاً ریال است، این پیش‌فرض درست است؛ اگر
// صفحه‌ای باید از تنظیم «نمایش تومان» پیروی کند باید به useMoney() کوچ کند.
// ۳۰۷ محل مصرف این دو تابع را کارت‌های ۰۵–۱۱ یکی‌یکی به useMoney() می‌برند —
// این فایل عمداً دست‌نخورده باقی مانده تا جاروب موج ۶ بدون شکستن از قبل اجرا شود.
import { formatMoney, parseMoneyInput, RIAL_LABEL, type MoneyDisplay } from '@/lib/money/display'

const RIAL_DISPLAY: MoneyDisplay = { unit: 'RIAL', unitLabel: RIAL_LABEL }

/** @deprecated کوچ به useMoney()/formatMoney از @/lib/money/display — کارت‌های ۰۵–۱۱ */
export function formatToman(value: number | null | undefined): string {
  return formatMoney(value, RIAL_DISPLAY)
}

/** @deprecated کوچ به useMoney()/parseMoneyInput از @/lib/money/display — کارت‌های ۰۶/۰۷/۱۰ */
export function parseTomanInput(raw: string): number | null {
  return parseMoneyInput(raw, RIAL_DISPLAY)
}

// ─── فاز ۲۷ کارت ۱۳ — متن‌های «ارثی از گروه» ──────────────────────────────────
//
// 🔴 پک §۱-الف: فیلد خالی روی کالا یعنی «از گروه ارث ببر» و هرگز ۰ ذخیره نمی‌شود. تنها
// چیزی که کاربر از مقدار ارثی می‌بیند همین متن است — نه مقداری که داخل ورودی بنشیند،
// چون مقدار نشسته در ورودی با اولین submit تبدیل به مقدار ذخیره‌شدهٔ خودِ کالا می‌شود
// و ارث‌بری برای همیشه قطع می‌شد.
//
// قالب‌بندی عددیِ وابسته به ICU (locale فارسی) این‌جا عمداً استفاده نمی‌شود — خروجیِ
// این متن‌ها نباید به نسخهٔ Node بسته باشد و قاعدهٔ کارت هم «عدد را دستی قالب نکن»
// است. همان تابع خصوصی lib/units/catalog.ts:149 کپی شده است.
const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

function toPersianDigits(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}

/** «ارثی از گروه: ۹٪» — و وقتی گروه هم مقداری ندارد، فقط «ارثی از گروه». */
export function inheritedPercentHint(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'ارثی از گروه'
  return `ارثی از گروه: ${toPersianDigits(value)}٪`
}

/** «ارثی از گروه: ۱۰» برای حداقل موجودی؛ نبودِ مقدار ⟹ «بدون حداقل موجودی». */
export function inheritedQtyHint(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'ارثی از گروه: بدون حداقل موجودی'
  return `ارثی از گروه: ${toPersianDigits(value)}`
}

/** «ارثی از گروه: معاف از مالیات» / «… مشمول مالیات». */
export function inheritedTaxExemptHint(value: boolean | null | undefined): string {
  if (value === null || value === undefined) return 'ارثی از گروه'
  return value ? 'ارثی از گروه: معاف از مالیات' : 'ارثی از گروه: مشمول مالیات'
}

/**
 * Q39=الف — کالایی که مهاجرت کارت ۰۳ عمداً دست‌نخورده گذاشت (`unitId = null`) همان
 * برچسب آزاد قدیمی‌اش را نشان می‌دهد. این متن تنها راهی است که فروشگاه این ردیف‌ها را
 * پیدا می‌کند تا خودش واحد تازه را انتخاب کند. برچسب خالی ⟹ هیچ متنی (null).
 */
export function legacyUnitHint(legacyUnit: string | null | undefined): string | null {
  const label = legacyUnit?.trim()
  if (!label) return null
  return `واحد قدیمی: ${label} — انتخاب واحد جدید`
}

/** «پارتی نامعلوم: ۳» — متن نشان Q34. */
export function unknownBatchBadgeLabel(count: number): string {
  return `پارتی نامعلوم: ${toPersianDigits(count)}`
}
