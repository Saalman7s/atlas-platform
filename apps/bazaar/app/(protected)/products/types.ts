export type BarcodeKind = 'UNIT' | 'PACK' | 'LOCAL'

// فاز ۲۷ کارت ۱۳ — این سه نوع عیناً enumهای schema.prisma (کارت ۰۴/۰۵) و
// app/api/products/extended-schema.ts (کارت ۱۲)اند. منبع حقیقت کارت ۱۲ است.
export type ItemType = 'GOOD' | 'SERVICE'
export type TracingMode = 'NONE' | 'BATCH' | 'SERIAL'

/**
 * تنظیمات ارثیِ گروه کالا که GET /api/products به‌ازای هر ردیف برمی‌گرداند (کارت ۱۲ —
 * خروجی `resolveInheritedCategorySettings`). فرم از همین برای نمایش «ارثی از گروه: …»
 * استفاده می‌کند و **هیچ‌وقت** ذخیره‌اش نمی‌کند: فیلد خالی روی کالا یعنی «ارث ببر».
 */
export interface ProductInheritedSettings {
  discountPercent: number
  taxRatePercent: number
  isTaxExempt: boolean
  minStockQty: number | null
  isProducible: boolean
  salesAccountId: string | null
  cogsAccountId: string | null
  inventoryAccountId: string | null
  vatAccountId: string | null
}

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
  // فاز ۴ بند ۲: دسته‌بندی اجباری است (تأمین‌کننده کارت ۲۴ اختیاری کرد — پایین‌تر)
  categoryId: string
  category: { id: string; name: string } | null
  // پیوست ۱ بند ۱-۲ (کارت اضافه‌شده): null یعنی تخفیف از دسته‌بندی ارث می‌برد
  discountPercent: number | null
  // ۰۴ ۱۴۰۵/۰۸/۱۰ (کارت ۲۴): اختیاری شد — null یعنی این کالا به تأمین‌کننده‌ای وصل نیست
  supplierId: string | null
  supplier: { id: string; name: string } | null
  trackInventory: boolean
  stockQty: number | null
  isAvailable: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
  barcodes: ProductBarcodeRow[]

  // ─── فاز ۲۷ کارت‌های ۰۴/۰۵/۱۲ — اطلاعات پایه ───────────────────────────────
  /** Q11=ب — خدمت نه موجودی دارد نه بارکد */
  type: ItemType
  /** Q6=ب — کد دستی/حسابداری؛ sku نیست و دست سامانه نیست */
  itemCode: string | null
  /** Q10=الف — null یعنی «از گروه ارث ببر»؛ ۰ یعنی «صریحاً صفر» */
  taxRatePercent: number | null
  /** Q10=الف — null یعنی «از گروه ارث ببر» */
  isTaxExempt: boolean | null
  /** Q10-ب=الف — فقط ذخیره در این فاز */
  moadianItemId: string | null
  /** Q14=الف — کلید تصویر (کارت ۱۴) */
  imageKey: string | null
  /** Q15=الف — null یعنی «از گروه ارث ببر»؛ ۰ یعنی «بدون حداقل موجودی» */
  minStockQty: number | null
  /** Q13=ج — یادداشت آزاد */
  note: string | null
  /** Q32=الف — مدت ماندگاری (روز)؛ null یعنی نامعلوم، نه صفر */
  shelfLifeDays: number | null
  /** Q28=الف */
  tracingMode: TracingMode
  /** Q8=ب — واحد اصلی از جدول واحد سازمان (کارت ۱۵)؛ null = ردیف‌های Q39 */
  unitId: string | null
  /** Q9/Q27=الف — واحد دوم و ضریبش روی خود کالا */
  secondaryUnitId: string | null
  secondaryUnitFactor: number | null
  brandId: string | null

  // ─── محاسبه‌شده‌های GET (کارت ۱۲) ──────────────────────────────────────────
  /** تنظیمات ارثی گروهِ همین کالا — فقط نمایشی */
  inherited: ProductInheritedSettings | null
  /** `minStockQty ?? inherited.minStockQty` — مبنای نشان «کمبود موجودی» (Q15) */
  effectiveMinStockQty: number | null

  // ─── شمارش‌های پارتی برای دو نشان ردیابی ───────────────────────────────────
  // 🔴 GET /api/products این دو را **هنوز برنمی‌گرداند** (کارت ۱۲ فقط `inherited` و
  // `effectiveMinStockQty` را افزود و این کارت اجازهٔ دست‌زدن به API را ندارد). پس
  // optionalاند: نبودشان = نشان رندر نمی‌شود، که با Q35 (ردیابی پیش‌فرض خاموش) هم
  // می‌خواند. موج ۴ (کارت ۱۸) که پارتی می‌سازد باید این دو را به GET اضافه کند.
  /** Q31 — شمار پارتی‌های این کالا که تا `Organization.expiryWarnDays` منقضی می‌شوند */
  nearExpiryBatchCount?: number | null
  /** Q34 — شمار پارتی‌های «نامعلوم (اولیه)» این کالا */
  unknownBatchCount?: number | null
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
