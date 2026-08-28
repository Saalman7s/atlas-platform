export interface SupplierSettlementInvoiceRow {
  id: string
  number: string
  confirmedAt: string | null
  exhibitionTitle: string | null
  itemCount: number
  qty: number
  debtToSupplier: number
  grossRevenue: number
  discountShare: number
  netMargin: number
}

export interface SupplierSettlementRow {
  supplierId: string
  supplierName: string
  itemCount: number
  qty: number
  debtToSupplier: number
  grossRevenue: number
  discountShare: number
  netMargin: number
  invoices: SupplierSettlementInvoiceRow[]
}

export interface SupplierSettlementResponse {
  success: true
  data: {
    totalDebt: number
    totalGrossRevenue: number
    totalMargin: number
    invoiceCount: number
    suppliers: SupplierSettlementRow[]
  }
}
