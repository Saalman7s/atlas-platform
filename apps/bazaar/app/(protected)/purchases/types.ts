// فاز ۱۷ گام ۱ — شکل دادهٔ فاکتور خرید سمت کلاینت.
// مبالغ همه `number` تومان‌اند (Int در دیتابیس) — هیچ Decimal ای در مرز API نیست.
export type PurchaseInvoiceStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED'
export type PaymentMethod = 'CASH' | 'CARD_TRANSFER' | 'CARD_READER'

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'نقدی',
  CARD_TRANSFER: 'کارت به کارت',
  CARD_READER: 'کارتخوان',
}

export interface PurchaseItemRow {
  id: string
  productId: string
  qty: number
  unitPrice: number
  amount: number
  discountAmount: number
  netAmount: number
  allocatedExpense: number
  landedUnitCost: number
  product?: { id: string; name: string; sku: string; unit: string | null }
}

export interface PaymentOutRow {
  id: string
  amount: number
  method: PaymentMethod
  paidAt: string
  ref: string | null
  cardMask: string | null
  note: string | null
  paidByStakeholderId: string | null
  paidByStakeholder?: { id: string; name: string } | null
}

export interface CapitalMoveRow {
  id: string
  kind: string
  amount: number
  occurredAt: string
  note: string | null
  stakeholder?: { id: string; name: string }
}

export interface PurchaseInvoiceRow {
  id: string
  number: string
  supplierId: string
  supplierNumber: string | null
  invoiceDate: string
  /** مهلت تسویهٔ مانده — به هیچ «نوع فاکتور»ی گره نخورده */
  dueDate: string | null
  subtotal: number
  discount: number
  total: number
  status: PurchaseInvoiceStatus
  note: string | null
  createdAt: string
  confirmedAt: string | null
  supplier?: { id: string; name: string }
  items: PurchaseItemRow[]
  paymentsOut?: PaymentOutRow[]
  capitalMoves?: CapitalMoveRow[]
  createdBy?: { name: string }
}

export interface PurchaseListResponse {
  success: true
  data: {
    items: PurchaseInvoiceRow[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }
}

export interface PurchaseItemPayload {
  productId: string
  qty: number
  unitPrice: number
  discountAmount?: number
}

export interface PurchasePayload {
  supplierId: string
  supplierNumber?: string | null
  invoiceDate: string
  dueDate?: string | null
  discount?: number
  note?: string | null
  items: PurchaseItemPayload[]
}

/**
 * مجموع پرداختی‌های ثبت‌شدهٔ یک فاکتور.
 *
 * ⚠️ «مانده اعتباری» = `total − paidOutAmount(row)` و **هیچ‌جا ذخیره نمی‌شود** — همیشه
 * از همین‌جا مشتق می‌شود (اصلاح ۱۴۰۵/۰۶/۱۴: اعتباری یک نوع فاکتور نیست، یک مانده است).
 */
export function paidOutAmount(row: PurchaseInvoiceRow): number {
  return (row.paymentsOut ?? []).reduce((sum, p) => sum + p.amount, 0)
}
