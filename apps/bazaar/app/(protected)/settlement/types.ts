export interface SettlementInvoiceRow {
  id: string
  number: string
  total: number
  sponsorAmount: number
  confirmedAt: string | null
  exhibitionTitle: string | null
}

export interface SettlementPersonRow {
  nationalId: string
  fullName: string | null
  sponsorCompanyName: string
  invoiceCount: number
  totalSponsorAmount: number
  invoices: SettlementInvoiceRow[]
}

export interface SettlementResponse {
  success: true
  data: {
    totalSponsorAmount: number
    invoiceCount: number
    people: SettlementPersonRow[]
  }
}
