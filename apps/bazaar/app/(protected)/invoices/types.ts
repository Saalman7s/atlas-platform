export type InvoiceStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED'
export type PaymentMethod = 'CASH' | 'CARD_READER' | 'CARD_TRANSFER'
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'TIMEOUT' | 'UNKNOWN'

export interface InvoiceListPayment {
  id: string
  method: PaymentMethod
  amount: number
  status: PaymentStatus
}

export interface InvoiceListItem {
  id: string
  productName: string
  qty: number
  lineTotal: number
  /** فاز ۱۹: قلم اشانتیون مشتری — API فهرست با `items: true` این فیلد را برمی‌گرداند */
  isFreebie: boolean
}

export interface InvoiceListRow {
  id: string
  number: string
  status: InvoiceStatus
  customerName: string | null
  customerPhone: string | null
  subtotal: number
  discount: number
  discountAmount: number
  sponsorAmount: number
  customerAmount: number
  total: number
  createdAt: string
  confirmedAt: string | null
  createdBy: { name: string } | null
  items: InvoiceListItem[]
  payments: InvoiceListPayment[]
}

export interface InvoiceListResponse {
  success: true
  data: {
    items: InvoiceListRow[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }
}

/** جمع پرداخت‌های موفق یک فاکتور — مبنای برچسب «پرداخت‌شده / ناقص / بدون پرداخت» */
export function paidAmount(row: InvoiceListRow): number {
  return row.payments
    .filter((p) => p.status === 'SUCCESS')
    .reduce((sum, p) => sum + p.amount, 0)
}
