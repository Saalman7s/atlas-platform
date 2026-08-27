export interface ProductBarcodeRow {
  id: string
  barcode: string
}

export interface ProductRow {
  id: string
  organizationId: string
  name: string
  price: number | null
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
