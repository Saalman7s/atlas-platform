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
  // فیچر «واحد واقعی اندازه‌گیری» — ارجاع به apps/bazaar/lib/units/catalog.ts، null یعنی هنوز دسته‌بندی نشده
  unitCode: string | null
  noBarcode: boolean
  categoryName: string | null
  brandName: string | null
  // فاز ۴ بند ۲: دسته‌بندی و تأمین‌کننده اجباری‌اند
  categoryId: string
  category: { id: string; name: string } | null
  // پیوست ۱ بند ۱-۲ (کارت اضافه‌شده): null یعنی تخفیف از دسته‌بندی ارث می‌برد
  discountPercent: number | null
  supplierId: string
  supplier: { id: string; name: string } | null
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
