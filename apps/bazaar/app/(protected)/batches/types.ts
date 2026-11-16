// فاز ۲۷ کارت ۲۴ — شکل دادهٔ صفحه‌های پارتی.
// Source: apps/bazaar/app/(protected)/inventory/discrepancies/types.ts
export const BATCHES_ROOT_KEY = 'batches'

export type BatchExpiryStatus = 'OK' | 'NEAR_EXPIRY' | 'EXPIRED'
export type BatchKind = 'BATCH' | 'SERIAL'

export interface BatchProductRef {
  id: string
  name: string
  unit: string | null
  unitCode: string | null
}

/** یک ردیف در فهرست پارتی‌های یک کالا */
export interface ProductBatchRow {
  id: string
  batchNo: string
  kind: BatchKind
  producedAt: string | null
  expiresAt: string | null
  qty: number
  isUnknown: boolean
  note: string | null
  createdAt: string
  createdById: string
  status: BatchExpiryStatus
  /** `null` = پارتی بی‌انقضا */
  daysUntilExpiry: number | null
}

export interface ProductBatchesResponse {
  success: boolean
  data: {
    product: BatchProductRef & { stockQty: number | null; tracingMode: 'NONE' | BatchKind }
    warnDays: number
    featureTracing: boolean
    items: ProductBatchRow[]
  }
}

export interface NearExpiryRow {
  id: string
  batchNo: string
  kind: BatchKind
  producedAt: string | null
  expiresAt: string
  qty: number
  isUnknown: boolean
  product: BatchProductRef
  status: BatchExpiryStatus
  daysUntilExpiry: number | null
}

export interface NearExpiryResponse {
  success: boolean
  data: {
    warnDays: number
    status: 'NEAR_EXPIRY' | 'EXPIRED'
    items: NearExpiryRow[]
    truncated: boolean
  }
}

export interface OpenTracingResponse {
  success: boolean
  data: { batchId: string; qty: number }
}

/**
 * 🔴 نقطهٔ پایانی «تقسیم پارتی نامعلوم» **مال کارت ۲۲** است و در لحظهٔ نوشتن این
 * کارت هنوز تحویل نشده (کارت ۲۲ در همین موج، موازی، در حال اجراست). کارت ۲۴ صریح
 * است: «The split operation is card 22's named endpoint — this card renders it and
 * must not re-implement it».
 *
 * پس آدرس حدس زده نمی‌شود. تا وقتی این مقدار `null` است، برگهٔ تقسیم باز می‌شود،
 * پارتی و وضعیتش را نشان می‌دهد و دکمهٔ ثبتش **غیرفعال** است با یک پیام فارسی —
 * یعنی fail-closed، نه یک POST به آدرسی که ۴۰۴ می‌دهد. وصل‌کردنش یک خط است.
 */
export const UNKNOWN_BATCH_SPLIT_ENDPOINT: string | null = null

/** شکل کمینه‌ای که برگهٔ تقسیم از پاسخ کارت ۲۲ می‌خواند — «جمع قبل/بعد». */
export interface SplitUnknownBatchResponse {
  success: boolean
  data?: {
    totalBefore?: number
    totalAfter?: number
    createdBatchCount?: number
  }
}

export interface SplitLineDraft {
  batchNo: string
  producedAt: string | null
  expiresAt: string | null
  qty: number | null
}
