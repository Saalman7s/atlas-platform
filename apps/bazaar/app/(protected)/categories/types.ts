export interface CategoryRow {
  id: string
  organizationId: string
  name: string
  slug: string
  parentId: string | null
  // فاز ۲۷ کارت ۰۱: ستون‌های درختی
  path: string
  depth: number
  isActive: boolean
  // Q6=الف+ب: coding-only fields — null یعنی «از نزدیک‌ترین گروه کددار بالادست»
  skuPrefix: string | null
  numericCode: number | null
  // ⚠️ null ≠ 0: null یعنی «از گروه/سازمان بالادست ارث ببر»، 0 یعنی «عمداً صفر».
  // هیچ‌وقت با || یا ?? 0 ادغام نشوند — فقط با ??.
  discountPercent: number | null
  taxRatePercent: number | null
  isTaxExempt: boolean | null
  minStockQty: number | null
  salesAccountId: string | null
  cogsAccountId: string | null
  inventoryAccountId: string | null
  vatAccountId: string | null
  // فاز ۱۷ بخش ج: قاعدهٔ قیمت‌گذاری گروه
  pricingMarkupPercent: number | null
  pricingThreshold: number | null
  pricingStepBelow: number | null
  pricingStepAtOrAbove: number | null
  isProducible: boolean
  description: string | null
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

/** Q3=ب: شمارش زیردرخت برای صفحهٔ تأیید جابه‌جایی */
export interface SubtreeCounts {
  categoryCount: number
  productCount: number
}

export interface SubtreeCountsResponse {
  success: true
  data: SubtreeCounts
}
