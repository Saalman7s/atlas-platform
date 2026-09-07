export interface SupplierRow {
  id: string
  organizationId: string
  name: string
  isActive: boolean
  phone: string | null
  address: string | null
  // ⚠️ فقط وقتی درخواست را ADMIN زده — مسیر مدیریت (این فایل) همیشه با requireAdmin
  // گیت شده، برخلاف GET سادهٔ گزینه‌های کشویی که فقط id/name می‌دهد
  bankAccount: string | null
  contactPerson: string | null
  note: string | null
  createdAt: string
  updatedAt: string
  productCount: number
  purchaseInvoiceCount: number
  /** فاز ۱۷: Σ PurchaseInvoice.total − Σ PaymentOut.amount روی فاکتورهای CONFIRMED */
  debtBalance: number
}

export interface SupplierListResponse {
  success: true
  data: {
    items: SupplierRow[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }
}

export type SupplierStatusFilter = 'all' | 'active' | 'inactive'
