export interface CategoryRow {
  id: string
  organizationId: string
  name: string
  slug: string
  parentId: string | null
  skuPrefix: string
  numericCode: number
  discountPercent: number
  createdAt: string
  updatedAt: string
}

export interface CategoryListResponse {
  success: true
  data: {
    items: CategoryRow[]
  }
}

/** یک ردیف با عمق محاسبه‌شده در درخت — برای تورفتگی در نمایش لیست مسطح */
export interface CategoryTreeRow extends CategoryRow {
  depth: number
}
