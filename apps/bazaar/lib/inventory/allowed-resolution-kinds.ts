// فاز ۱۹ کارت 22c (۰۴، ۱۴۰۵/۰۸/۰۴، BZR-M26 — تصمیم ۳): دروازهٔ نوع نتیجه/جهت مغایرت.
// کدام نوع نتیجه اجازه دارد یک ردیف دفتر مغایرت را ببندد به دو چیز بستگی دارد: منبع
// (source) و علامت qty (ق۲ پک: مثبت = کسری، منفی = اضافه). سه جهت ممکن:
//
//   STOCK_COUNT qty>0 («کسری» — شمارش کمتر از سیستم): WASTAGE · PURCHASE_INVOICE_ERROR
//     · RECIPE_INACCURATE
//   STOCK_COUNT qty<0 («مازاد» — شمارش بیشتر از سیستم): UNRECORDED_PURCHASE ·
//     SUPPLIER_FREEBIE · PURCHASE_INVOICE_ERROR · RECIPE_INACCURATE
//   PRODUCTION_SHORTAGE («کسری تولید» — qty همیشه مثبت، open-discrepancy.ts:37 هرگز
//     ردیفی با shortageQty<=0 نمی‌سازد): هر پنج نوع.
//
// این فایل فقط خودِ دروازه است — خالص، بدون db، بدون Prisma runtime import (فقط تایپ).
// دو مصرف‌کننده: resolve-discrepancy.ts (دروازهٔ واقعی — رد با ۴۲۲ پیش از قفل خوش‌بینانه،
// پایین‌تر از خوانش ردیف) و کارت 22d (دیالوگ — غیرفعال‌کردن گزینه‌های نامتناظر در UI،
// صرفاً تجربهٔ کاربری؛ دروازهٔ واقعی همین‌جا و در دیسپچر است، نه در کلاینت).
import type { $Enums } from '@prisma/bazaar-client'

export type DiscrepancySource = $Enums.DiscrepancySource
export type DiscrepancyResolutionKind = $Enums.DiscrepancyResolutionKind

export type DiscrepancyDirection = 'STOCK_COUNT_SHORTAGE' | 'STOCK_COUNT_SURPLUS' | 'PRODUCTION_SHORTAGE'

export interface DiscrepancyDirectionInput {
  source: DiscrepancySource
  /** علامت‌دار — CHECK دیتابیس `qty <> 0` تضمین می‌کند هرگز صفر نیست. */
  qty: number
}

const STOCK_COUNT_SHORTAGE_KINDS: readonly DiscrepancyResolutionKind[] = [
  'WASTAGE',
  'PURCHASE_INVOICE_ERROR',
  'RECIPE_INACCURATE',
]

const STOCK_COUNT_SURPLUS_KINDS: readonly DiscrepancyResolutionKind[] = [
  'UNRECORDED_PURCHASE',
  'SUPPLIER_FREEBIE',
  'PURCHASE_INVOICE_ERROR',
  'RECIPE_INACCURATE',
]

// PRODUCTION_SHORTAGE: هر پنج نوع (تصمیم ۳) — qty این منبع همیشه مثبت است، پس اصلاً
// شاخهٔ «مازاد تولید» وجود ندارد.
const PRODUCTION_SHORTAGE_KINDS: readonly DiscrepancyResolutionKind[] = [
  'WASTAGE',
  'PURCHASE_INVOICE_ERROR',
  'RECIPE_INACCURATE',
  'SUPPLIER_FREEBIE',
  'UNRECORDED_PURCHASE',
]

/** جهت یک ردیف مغایرت از روی source/qty — فقط این سه مقدار، هیچ حالت چهارمی نیست. */
export function discrepancyDirection(input: DiscrepancyDirectionInput): DiscrepancyDirection {
  if (input.source === 'PRODUCTION_SHORTAGE') return 'PRODUCTION_SHORTAGE'
  return input.qty > 0 ? 'STOCK_COUNT_SHORTAGE' : 'STOCK_COUNT_SURPLUS'
}

/** برچسب فارسی سند کارت — دقیقاً «کسری» / «مازاد» / «کسری تولید»، چیز دیگری نه. */
export function directionLabel(direction: DiscrepancyDirection): string {
  switch (direction) {
    case 'STOCK_COUNT_SHORTAGE':
      return 'کسری'
    case 'STOCK_COUNT_SURPLUS':
      return 'مازاد'
    case 'PRODUCTION_SHORTAGE':
      return 'کسری تولید'
  }
}

/** پنج نوع نتیجه، فیلترشده روی جهت همین ردیف — resolveDiscrepancy (دروازهٔ واقعی) و
 *  کارت 22d (دیالوگ) هر دو همین یک تابع را صدا می‌زنند؛ دو فهرست جدا نگه‌داشتنی نیست. */
export function allowedResolutionKinds(input: DiscrepancyDirectionInput): readonly DiscrepancyResolutionKind[] {
  switch (discrepancyDirection(input)) {
    case 'STOCK_COUNT_SHORTAGE':
      return STOCK_COUNT_SHORTAGE_KINDS
    case 'STOCK_COUNT_SURPLUS':
      return STOCK_COUNT_SURPLUS_KINDS
    case 'PRODUCTION_SHORTAGE':
      return PRODUCTION_SHORTAGE_KINDS
  }
}

/** پیام فارسی قابل‌نمایش به کاربر — جهت را نام می‌برد («کسری»/«مازاد»/«کسری تولید»)،
 *  نه فقط «مجاز نیست» خام. resolve-discrepancy.ts/route.ts این را مستقیم صدا می‌زنند؛
 *  کلاس خطا پیام را در زمان throw نمی‌سازد تا پیام همیشه از همین یک تابع بیاید. */
export function resolutionKindNotAllowedMessage(input: DiscrepancyDirectionInput): string {
  return `این نوع نتیجه برای «${directionLabel(discrepancyDirection(input))}» مجاز نیست`
}

/** ۴۲۲ RESOLUTION_KIND_NOT_ALLOWED (سند کارت 22c) — resolveDiscrepancy این را پیش از
 *  قفل خوش‌بینانه پرتاب می‌کند (کلاینتی که دیالوگ کارت 22d را دور بزند یا مستقیم API را
 *  صدا بزند هم همین‌جا رد می‌شود، نه فقط در UI). پیام از resolutionKindNotAllowedMessage
 *  همین فایل می‌آید — کلاس فقط فیلدهای خام را نگه می‌دارد، همان الگوی ClosedPeriodError
 *  (closed-period-guard.ts) + closedPeriodMessage. */
export class DiscrepancyResolutionKindNotAllowedError extends Error {
  constructor(
    public readonly kind: DiscrepancyResolutionKind,
    public readonly source: DiscrepancySource,
    public readonly qty: number,
  ) {
    super(`RESOLUTION_KIND_NOT_ALLOWED:${kind}`)
  }
}
