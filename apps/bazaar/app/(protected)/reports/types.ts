export type PaymentMethod = 'CASH' | 'CARD_READER' | 'CARD_TRANSFER'

export interface ReportKpi {
  totalSales: number
  grossProfit: number
  invoiceCount: number
  avgInvoiceAmount: number
  freebies: { qty: number; lineCount: number }
}

export interface DailyTrendPoint {
  date: string // YYYY-MM-DD (روز تقویمی تهران)
  amount: number
}

export interface TopProductRow {
  productId: string
  productName: string
  qty: number
  totalAmount: number
  freebieQty: number
}

export interface CategoryBreakdownRow {
  categoryId: string
  categoryName: string
  totalAmount: number
}

export interface SupplierBreakdownRow {
  supplierId: string
  supplierName: string
  totalAmount: number
  grossProfit: number
}

export interface PaymentBreakdownRow {
  method: PaymentMethod
  amount: number
  count: number
}

export interface SponsorStatusRow {
  beneficiaryId: string
  nationalId: string
  fullName: string | null
  sponsorCompanyName: string
  usedCeiling: number
  ceilingPerPerson: number
  percentUsed: number
}

export interface ReportSummary {
  range: { from: string; to: string }
  kpi: ReportKpi
  dailyTrend: DailyTrendPoint[]
  topProducts: TopProductRow[]
  categoryBreakdown: CategoryBreakdownRow[]
  supplierBreakdown: SupplierBreakdownRow[]
  paymentBreakdown: PaymentBreakdownRow[]
  sponsorStatus: SponsorStatusRow[]
  returns: { count: number; totalAmount: number }
}

export interface ReportSummaryResponse {
  success: true
  data: ReportSummary
}
