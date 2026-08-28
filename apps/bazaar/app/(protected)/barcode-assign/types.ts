export type BarcodeKind = 'UNIT' | 'PACK' | 'LOCAL'

export interface QueueProduct {
  id: string
  name: string
  sku: string
  price: number | null
  unit: string | null
  purchasePrice: number | null
  createdAt: string
}

export interface AssignedBarcode {
  id: string
  barcode: string
  kind: BarcodeKind
  packQty: number
  label: string | null
  createdAt: string
}

export interface SelectedProduct {
  id: string
  name: string
  sku: string
  price: number | null
  unit: string | null
  noBarcode: boolean
  barcodes: AssignedBarcode[]
}
