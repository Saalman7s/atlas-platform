// Source: apps/bazaar/app/(protected)/accounting/books/types.ts (همان الگو)
// CostCenter بدون bookSetId (ت۲۴) — depth از buildAccountTree می‌آید.

export interface CostCenterRow {
  id: string
  organizationId: string
  code: string
  name: string
  parentId: string | null
  isActive: boolean
  description: string | null
  createdAt: string
  updatedAt: string
  /** عمق در درخت — از buildAccountTree در مرز API محاسبه می‌شود */
  depth: number
}

export interface CostCenterListResponse {
  success: true
  data: {
    items: CostCenterRow[]
  }
}
