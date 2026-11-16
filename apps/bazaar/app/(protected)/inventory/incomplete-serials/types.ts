// فاز ۲۷ کارت ۲۴ (Q30-ب / Q36=الف) — شکل دادهٔ «سریال‌های ناتمام».
export const INCOMPLETE_SERIALS_ROOT_KEY = 'incomplete-serials'

export interface IncompleteSerialRow {
  id: string
  /** `batchNo` جانشینی که کارت ۲۰ در لحظهٔ فروش گذاشته */
  placeholderBatchNo: string
  qty: number
  note: string | null
  createdAt: string
  product: { id: string; name: string; unit: string | null; unitCode: string | null }
  invoiceItemId: string | null
  productNameAtSale: string
  invoiceId: string | null
  invoiceNumber: string | null
  soldAt: string
}

export interface IncompleteSerialsResponse {
  success: boolean
  data: { items: IncompleteSerialRow[] }
}

export interface CompleteSerialResponse {
  success: boolean
  data: {
    id: string
    batchNo: string
    isUnknown: boolean
    note: string | null
    /** فقط برای ممیزی — این شناسه‌ها **تغییر نکرده‌اند** */
    invoiceItemIds: string[]
  }
}
