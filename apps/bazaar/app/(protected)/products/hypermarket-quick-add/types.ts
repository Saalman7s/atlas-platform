export type QuickAddLookupStatus = 'duplicate' | 'not_found' | 'found'

export interface QuickAddLookupResult {
  status: QuickAddLookupStatus
  barcode: string
  product?: { id: string; name: string }
  name?: string
  brandName?: string
  description?: string
}

export interface QuickAddPayload {
  barcode: string
  name: string
  brandName: string | null
  supplierId: string
  price: number
}

export interface QuickAddedProduct {
  id: string
  name: string
  sku: string
  price: number | null
}
