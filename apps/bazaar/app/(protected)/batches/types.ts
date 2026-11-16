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
 * نقطهٔ پایانی «تقسیم پارتی نامعلوم» **مال کارت ۲۲** است (`b7875f5e`). کارت ۲۴ صریح
 * است که این صفحه فقط آن را «رندر می‌کند و دوباره پیاده‌سازی نمی‌کند» — پس این‌جا
 * نه اعتبارسنجی تجاری هست، نه حساب موجودی: فرم همان چهار فیلدی را می‌گیرد که
 * `splitBodySchema` آن مسیر می‌خواهد، و جمع قبل/بعد را از پاسخش می‌خواند.
 *
 * 🔴 عمداً زیر `/api/inventory/count/` است و نه زیر `/api/batches/`: تقسیم یک حرکت
 * انبار است (دو `applyStockMove` در یک تراکنش) و محافظ دورهٔ بسته دارد. کارت ۲۴
 * اجازهٔ ساخت هیچ مسیر API بیرون `app/api/batches/**` را ندارد و نساخته.
 */
export const UNKNOWN_BATCH_SPLIT_ENDPOINT = '/api/inventory/count/split-unknown-batch'

/** بدنهٔ درخواست — عیناً `splitBodySchema` کارت ۲۲؛ یک تقسیم در هر درخواست. */
export interface SplitUnknownBatchRequest {
  productId: string
  splitQty: number
  newBatchNo: string
  newExpiresAt?: string | null
  note: string
}

/** پاسخ کارت ۲۲ — «جمع قبل/بعد» که برگه نشان می‌دهد، از همین می‌آید. */
export interface SplitUnknownBatchResponse {
  success: boolean
  data: {
    unknownBatchId: string
    newBatchId: string
    splitQty: number
    unknownBatchQtyAfter: number
    newBatchQtyAfter: number
  }
}
