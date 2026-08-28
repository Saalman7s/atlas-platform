export interface CartItem {
  productId: string
  productName: string
  sku: string
  unitPrice: number
  unit: string | null
  qty: number
  barcodeScanned: string | null
}

export interface ProductLookupResult {
  productId: string
  name: string
  sku: string
  price: number | null
  unit: string | null
  barcodeScanned: string
  /** اگر بارکد اسکن‌شده از نوع PACK بود، تعداد داخل بسته — باید همین تعداد به سبد اضافه شود */
  packQty: number
}

export interface NoBarcodeProduct {
  id: string
  name: string
  sku: string
  price: number | null
  unit: string | null
}

export type InvoiceStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED'

export interface ActiveSponsorAgreement {
  agreementId: string
  sponsorCompanyId: string
  sponsorCompanyName: string
  companyPercent: number
  discountPercent: number
  ceilingPerPerson: number
}

export interface BeneficiaryLookupResult {
  fullName: string | null
  usedCeiling: number
  remainingCeiling: number
  terms: { companyPercent: number; discountPercent: number; ceilingPerPerson: number }
}

export interface InvoiceItemRow {
  id: string
  productId: string
  productName: string
  barcodeScanned: string | null
  unitPrice: number
  qty: number
  lineTotal: number
}

export interface InvoiceRow {
  id: string
  organizationId: string
  exhibitionId: string | null
  number: string
  status: InvoiceStatus
  customerName: string | null
  customerPhone: string | null
  subtotal: number
  discount: number
  total: number
  beneficiaryId: string | null
  sponsorAmount: number
  customerAmount: number
  discountAmount: number
  createdById: string
  createdAt: string
  updatedAt: string
  confirmedAt: string | null
  items: InvoiceItemRow[]
}
