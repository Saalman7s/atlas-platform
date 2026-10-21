// فاز ۲۱ — انواع دفتر دارایی ثابت.
// مصرف‌کنندگان: کارت ۱۰ (این صفحه)، کارت ۱۱ (جزئیات دارایی)، کارت ۱۲ (اجرای استهلاک).
// ق۱ پک: دارایی ثابت StockMove یا PurchaseInvoiceItem نمی‌سازد — cost هرگز وارد cogs نمی‌شود.
// ق۱۳ (کارت ۳۸): «هر دو NULL» = «نه مشمول استهلاک» — تنها مدیر از صفحهٔ دارایی تاریخ می‌دهد.

/** برچسب ثابت وضعیت «نه مشمول استهلاک» — یک جا تعریف، سه فایل مصرف می‌کنند (کارت ۳۸). */
export const NOT_IN_SERVICE_LABEL = 'نه مشمول استهلاک'

export type AssetStatus = 'ACTIVE' | 'DISPOSED'
export type DepreciationMethod = 'STRAIGHT_LINE' | 'DECLINING_BALANCE'
export type AssetDisposalKind = 'SALE' | 'SCRAP' | 'LOSS'

export const DEPRECIATION_METHOD_LABEL: Record<DepreciationMethod, string> = {
  STRAIGHT_LINE: 'خط مستقیم',
  DECLINING_BALANCE: 'نزولی',
}

export const ASSET_STATUS_LABEL: Record<AssetStatus, string> = {
  ACTIVE: 'فعال',
  DISPOSED: 'واگذارشده',
}

// ── جدول استهلاکات مادهٔ ۱۴۹ (کارت ۲۹) ────────────────────────────────────

export interface TaxRateRow {
  id: string
  tableVersion: string
  groupNo: number
  groupTitle: string
  rowNo: string
  assetTitle: string
  method: DepreciationMethod | null
  ratePercent: number | null
  usefulLifeYears: number | null
  note: string | null
}

export interface TaxRateListResponse {
  success: true
  data: { items: TaxRateRow[] }
}

/** خلاصهٔ ردیف انتخاب‌شده که در payload گروه دارایی برمی‌گردد */
export interface TaxRateRef {
  groupNo: number
  rowNo: string
  assetTitle: string
}

export const TAX_RATES_ROOT_KEY = 'bazaar-tax-depreciation-rates'

// ── گروه دارایی ─────────────────────────────────────────────────────────────

export interface AssetGroupRow {
  id: string
  name: string
  defaultMethod: DepreciationMethod
  defaultUsefulLifeYears: number | null
  defaultAnnualRatePercent: number | null
  taxTableRef: string | null
  taxRateId: string | null
  taxRate: TaxRateRef | null
  isActive: boolean
  _count: { assets: number }
}

export interface AssetGroupListResponse {
  success: true
  data: { items: AssetGroupRow[] }
}

export interface CreateAssetGroupPayload {
  name: string
  defaultMethod?: DepreciationMethod
  defaultUsefulLifeYears?: number | null
  defaultAnnualRatePercent?: number | null
  taxTableRef?: string | null
  taxRateId?: string | null
}

export interface UpdateAssetGroupPayload {
  id: string
  name?: string
  defaultMethod?: DepreciationMethod
  defaultUsefulLifeYears?: number | null
  defaultAnnualRatePercent?: number | null
  taxTableRef?: string | null
  taxRateId?: string | null
  isActive?: boolean
}

// ── دارایی ثابت ─────────────────────────────────────────────────────────────

export interface AssetRow {
  id: string
  name: string
  code: string | null
  acquiredAt: string
  cost: number
  salvageValue: number
  method: DepreciationMethod
  usefulLifeYears: number | null
  annualRatePercent: number | null
  /** هر دو null = «نه مشمول استهلاک» (ق۱۳) — تنها مدیر از صفحهٔ دارایی این را پر می‌کند */
  depreciationStartJalaliYear: number | null
  depreciationStartJalaliMonth: number | null
  priorAccumulatedDepreciation: number
  status: AssetStatus
  note: string | null
  createdAt: string
  assetGroup: { id: string; name: string } | null
  supplier: { id: string; name: string } | null
  createdBy: { name: string } | null
  disposal: { id: string; kind: AssetDisposalKind; disposedAt: string } | null
  _count: { depreciationEntries: number }
  /** محاسبه‌شده توسط GET /api/assets — جمع priorAccumulated + اجراها */
  totalDepreciation: number
  /** محاسبه‌شده توسط GET /api/assets — cost − totalDepreciation، حداقل صفر */
  bookValue: number
}

export interface AssetListResponse {
  success: true
  data: {
    items: AssetRow[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }
}

export interface CreateAssetPayload {
  name: string
  code?: string | null
  assetGroupId?: string | null
  supplierId?: string | null
  acquiredAt: string
  cost: number
  salvageValue?: number
  method?: DepreciationMethod
  usefulLifeYears?: number | null
  annualRatePercent?: number | null
  priorAccumulatedDepreciation?: number
  note?: string | null
  // 🔴 ق۱۳ (کارت ۳۸): depreciationStartJalaliYear/Month از CreateAssetPayload حذف شد —
  // تنها مدیر از PUT /api/assets/[id]/in-service آن را ثبت می‌کند.
}

export interface UpdateAssetPayload {
  id: string
  name?: string
  code?: string | null
  note?: string | null
  assetGroupId?: string | null
  supplierId?: string | null
  // فیلدهای قفل‌شده پس از اولین Entry — کلاینت فقط وقتی hasEntries=false اینها را می‌فرستد
  cost?: number
  salvageValue?: number
  method?: DepreciationMethod
  usefulLifeYears?: number | null
  annualRatePercent?: number | null
  priorAccumulatedDepreciation?: number
  // 🔴 ق۱۳ (کارت ۳۸): depreciationStartJalaliYear/Month از UpdateAssetPayload حذف شد —
  // تنها مدیر از PUT /api/assets/[id]/in-service آن را ثبت یا برمی‌گرداند.
}

// ── کلیدهای query — صادرشده تا کارت‌های ۱۱ و ۱۲ دوباره تعریف نکنند ───────────

export const ASSETS_ROOT_KEY = 'bazaar-assets'
export const ASSET_GROUPS_ROOT_KEY = 'bazaar-asset-groups'
