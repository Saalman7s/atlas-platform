export interface CartItem {
  productId: string
  productName: string
  unitPrice: number
  qty: number
  barcodeScanned: string | null
}

export interface ProductLookupResult {
  productId: string
  name: string
  price: number | null
  barcodeScanned: string
}

export type InvoiceStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED'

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
  createdById: string
  createdAt: string
  updatedAt: string
  confirmedAt: string | null
  items: InvoiceItemRow[]
}
