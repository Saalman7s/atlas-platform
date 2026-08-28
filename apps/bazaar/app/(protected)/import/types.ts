export type ImportRowStatus = 'NEW' | 'DUPLICATE' | 'PROBLEM'
export type ImportBatchStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED'
export type ImportBatchCurrency = 'RIAL' | 'TOMAN'

export interface ImportBatchItemRow {
  id: string
  rowIndex: number
  supplierCode: string | null
  rawName: string
  nameNormalized: string
  unit: string | null
  qty: number
  unitPrice: number
  amount: number
  discountAmount: number
  netAmount: number
  packQty: number | null
  status: ImportRowStatus
  problemReason: string | null
  productId: string | null
  /** فقط در پاسخ /api/import/pdf/parse — محاسبهٔ آنی برای پیش‌نمایش، چیزی ذخیره نمی‌شود */
  sellPricePreview?: number | null
  priceNeedsReview?: boolean
}

export interface ImportBatchDetail {
  id: string
  organizationId: string
  supplierId: string
  supplier: { id: string; name: string }
  // فاز ۴ بند ۲: دسته‌بندی هم مثل تأمین‌کننده پیش از آپلود انتخاب می‌شود
  categoryId: string
  category: { id: string; name: string }
  fileName: string
  fileSize: number
  currency: ImportBatchCurrency
  status: ImportBatchStatus
  invoiceDate: string | null
  uploadedAt: string
  confirmedAt: string | null
  totalRows: number
  newCount: number
  duplicateCount: number
  problemCount: number
  items: ImportBatchItemRow[]
}

export interface Supplier {
  id: string
  name: string
}

export interface CategoryOption {
  id: string
  name: string
}
