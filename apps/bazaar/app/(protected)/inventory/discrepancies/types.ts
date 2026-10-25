// Source: apps/bazaar/app/(protected)/assets/types.ts (همان الگوی برچسب‌ها + ریشهٔ کلید query)
// فاز ۱۹ کارت ۱۵ — انواع صفحهٔ «دفتر مغایرت انبار» (سند
// docs/bazaar/features/inventory-discrepancy.md §۲-۲ ردیف ۳، §۵ پ۱۰ ب و پ۲).
//
// 🔴 قرارداد این فایل، سه مسیر API است و نه چیز دیگری:
//   GET  /api/inventory/discrepancies               (کارت ۰۵ — فهرست)
//   GET  /api/inventory/discrepancies/[id]          (کارت ۰۵ — جزئیات)
//   POST /api/inventory/discrepancies/[id]/resolve  (کارت ۰۷/۱۱w/۱۲/۱۳ — ثبت نتیجه)
// هر سه فقط ADMIN+ (پ۷ الف)؛ گیت سمت سرور است و این صفحه هم خودش redirect می‌کند.

/** schema.prisma:2403 (`DiscrepancySource`). */
export type DiscrepancySource = 'PRODUCTION_SHORTAGE' | 'STOCK_COUNT'
/** schema.prisma:2410 (`DiscrepancyStatus`) — پ۸ الف: بدون وضعیت میانی. */
export type DiscrepancyStatus = 'OPEN' | 'RESOLVED'
/** schema.prisma:2416 (`DiscrepancyResolutionKind`) — پ۲ ب: دقیقاً پنج نوع. */
export type DiscrepancyResolutionKind =
  | 'PURCHASE_INVOICE_ERROR'
  | 'RECIPE_INACCURATE'
  | 'SUPPLIER_FREEBIE'
  | 'WASTAGE'
  | 'UNRECORDED_PURCHASE'

/** متن ستون «منبع» — متن کارت ۱۵ عیناً همین دو رشته را می‌خواهد. */
export const DISCREPANCY_SOURCE_LABEL: Record<DiscrepancySource, string> = {
  PRODUCTION_SHORTAGE: 'کسری تولید',
  STOCK_COUNT: 'اختلاف شمارش',
}

export const DISCREPANCY_STATUS_LABEL: Record<DiscrepancyStatus, string> = {
  OPEN: 'باز',
  RESOLVED: 'بررسی‌شده',
}

export const RESOLUTION_KIND_LABEL: Record<DiscrepancyResolutionKind, string> = {
  PURCHASE_INVOICE_ERROR: 'اشتباه فاکتور خرید',
  RECIPE_INACCURATE: 'فرمول نادقیق',
  SUPPLIER_FREEBIE: 'اشانتیون تأمین‌کننده',
  WASTAGE: 'ضایعات',
  UNRECORDED_PURCHASE: 'خرید ثبت‌نشده',
}

/** ترتیب نمایش پنج نوع در کشوی فرم و در چیپ‌های فیلتر — یک جا، تا دو فهرست نشوند. */
export const RESOLUTION_KINDS: readonly DiscrepancyResolutionKind[] = [
  'WASTAGE',
  'PURCHASE_INVOICE_ERROR',
  'SUPPLIER_FREEBIE',
  'UNRECORDED_PURCHASE',
  'RECIPE_INACCURATE',
]

/** یک‌خطی «این نوع نتیجه چه می‌کند» — زیر کشوی انتخاب نوع، از خودِ سند §۵. */
export const RESOLUTION_KIND_HINT: Record<DiscrepancyResolutionKind, string> = {
  WASTAGE: 'اصلاح موجودی + هزینهٔ دوره (ردیف جدا از بهای تمام‌شدهٔ فروش) — پ۱۱.',
  PURCHASE_INVOICE_ERROR:
    'مقدار همان قلم فاکتور خرید تأییدشده اصلاح می‌شود (و در صورت نیاز قیمت واحدش) — فاکتور، بهای تمام‌شده، حرکت انبار و ماندهٔ تأمین‌کننده با هم. پ۴ الف / OQ-3 الف.',
  SUPPLIER_FREEBIE:
    'یک قلم با قیمت ۰ روی همان فاکتور خرید تأییدشده ثبت می‌شود و بها با میانگین موزون کل گردش حساب می‌شود — پ۳.',
  UNRECORDED_PURCHASE: 'از همین صفحه یک فاکتور خرید تأییدشده ساخته می‌شود — پ۱۲.',
  RECIPE_INACCURATE:
    'ورودی‌های فرمول همان سند تولید جایگزین می‌شود؛ اگر موجودی کالا منفی باشد یک اصلاح انبار آن را صفر می‌کند — پ۵ ب.',
}

// ─────────────────────────────────────────────────────────────────────────────
// شکل پاسخ‌های کارت ۰۵
// ─────────────────────────────────────────────────────────────────────────────

/** 🔴 `unitCode` اختیاری است چون مسیر کارت ۰۵ امروز فقط `unit` (برچسب آزاد) را
 *  select می‌کند. `formatItemQty` با unitCode=null همان رفتار قهقرایی را می‌دهد
 *  (عدد خام + برچسب آزاد)؛ لحظه‌ای که کارت ۰۵ `unitCode: true` را اضافه کند، همین
 *  صفحه بدون یک خط تغییر مقدار را با تبدیل واحد واقعی نشان می‌دهد. */
export interface DiscrepancyProductRef {
  id: string
  name: string
  unit: string | null
  unitCode?: string | null
}

export interface DiscrepancyRow {
  id: string
  source: DiscrepancySource
  /** علامت‌دار (schema.prisma:2443): مثبت = کسری، منفی = اضافهٔ کشف‌شده. هرگز صفر. */
  qty: number
  /** null یعنی `trackInventory=false`، نه صفر (schema.prisma:2446). */
  systemQtyAtDiscovery: number | null
  status: DiscrepancyStatus
  resolutionKind: DiscrepancyResolutionKind | null
  resolvedAt: string | null
  createdAt: string
  product: DiscrepancyProductRef
  productionInputId: string | null
  productionOrderId: string | null
  /** 🔴 امروز در پاسخ **فهرست** نیست (کارت ۰۵ فقط در جزئیات `resolvedBy` را select
   *  می‌کند) — ستون «بررسی‌کننده» تا آن موقع «—» می‌دهد و نامش را در Sheet نشان
   *  می‌دهیم. گزارش کارت ۱۵ این را به مدیر داده. */
  resolverName?: string | null
}

export interface DiscrepancyListResponse {
  success: true
  data: {
    items: DiscrepancyRow[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }
}

export interface DiscrepancyDetail extends DiscrepancyRow {
  resolutionNote: string | null
  resolverName: string | null
  stockMoveId: string | null
  expenseDocId: string | null
  purchaseInvoiceId: string | null
  createdById: string
}

export interface DiscrepancyDetailResponse {
  success: true
  data: DiscrepancyDetail
}

export interface OpenCountResponse {
  success: true
  data: { openCount: number }
}

// ─────────────────────────────────────────────────────────────────────────────
// بدنهٔ POST .../resolve — عیناً zod همان مسیر (کارت ۰۷ + ۱۱w + ۱۲ + ۱۳)
// ─────────────────────────────────────────────────────────────────────────────

/** کارت ۱۳ / OQ-4 = ج. **هیچ‌وقت پیش‌فرض نمی‌گیرد** — فقط بعد از CHOICE_REQUIRED و
 *  فقط با کلیک صریح کاربر فرستاده می‌شود. */
export type ResolutionPeriodChoice = 'CURRENT_PERIOD' | 'REOPEN'

export type ResolveBody =
  | { kind: 'WASTAGE'; payload: Record<string, never> }
  | {
      kind: 'RECIPE_INACCURATE'
      payload: { recipeId: string; inputs: { productId: string; qty: number }[] }
    }
  | { kind: 'SUPPLIER_FREEBIE'; payload: { supplierId?: string | null; purchaseInvoiceId: string } }
  | {
      kind: 'UNRECORDED_PURCHASE'
      payload: { supplierId: string; amount: number; invoiceDate?: string | null }
    }
  | {
      kind: 'PURCHASE_INVOICE_ERROR'
      payload: {
        purchaseInvoiceId: string
        purchaseInvoiceItemId: string
        /** مقدار **پایه**، همان واحد ستون `PurchaseInvoiceItem.qty` (نه واحد نمایشی). */
        correctedQty: number
        /** کارت ۱۲ — اختیاری؛ نبودش یعنی «قیمت واحد همان بماند». */
        correctedUnitPrice?: number | null
      }
    }

export interface ResolveRequest {
  id: string
  note: string
  periodChoice?: ResolutionPeriodChoice | null
  body: ResolveBody
}

export interface ResolveResult {
  id: string
  stockMoveId: string | null
  expenseDocId: string | null
  purchaseInvoiceId: string | null
}

// ─────────────────────────────────────────────────────────────────────────────
// پاسخ‌های «دوره» — کارت ۱۳ (OQ-4 = ج)
// ─────────────────────────────────────────────────────────────────────────────

export interface ResolutionPeriodRef {
  id: string
  jalaliYear: number
  quarter: number
}

/** چهار شکلی که مسیر resolve در بدنهٔ JSON برمی‌گرداند. تفکیک با `action` است، نه با
 *  کد HTTP — دو تا از چهار تا ۴۰۹ می‌دهند و کد HTTP تنهایی آن‌ها را از هم جدا نمی‌کند. */
export interface ResolutionPeriodSignal {
  action: 'CHOICE_REQUIRED' | 'REOPEN_REQUIRED' | 'NO_OPEN_PERIOD' | 'OPEN_PERIOD_NOT_STARTED' | 'OPEN_PERIOD_IN_PAST'
  naturalPeriod: ResolutionPeriodRef
  targetPeriod?: ResolutionPeriodRef
  wouldRecordNote?: string
}

/** «دورهٔ ۳ سال ۱۴۰۵» — همان شکلی که `closedPeriodMessage` سمت سرور می‌سازد. */
export function formatPeriodLabel(p: ResolutionPeriodRef): string {
  return `دورهٔ ${p.quarter.toLocaleString('fa-IR')} سال ${p.jalaliYear.toLocaleString('fa-IR', { useGrouping: false })}`
}

export const DISCREPANCIES_ROOT_KEY = 'bazaar-inventory-discrepancies'
