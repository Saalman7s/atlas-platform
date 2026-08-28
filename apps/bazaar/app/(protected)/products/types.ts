export type BarcodeKind = 'UNIT' | 'PACK' | 'LOCAL'

export interface ProductBarcodeRow {
  id: string
  barcode: string
  kind: BarcodeKind
  packQty: number
  label: string | null
}

export interface ProductRow {
  id: string
  organizationId: string
  name: string
  nameNormalized: string
  sku: string
  price: number | null
  purchasePrice: number | null
  unit: string | null
  noBarcode: boolean
  categoryName: string | null
  brandName: string | null
  trackInventory: boolean
  stockQty: number | null
  isAvailable: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
  barcodes: ProductBarcodeRow[]
}

export interface ProductListResponse {
  success: true
  data: {
    items: ProductRow[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }
}
