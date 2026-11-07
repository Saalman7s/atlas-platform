// فاز ۱۷ گام ۳ — شکل دادهٔ سند تولید سمت کلاینت.
// مبالغ همه `number` ریال‌اند (Decimal(20,0) در دیتابیس، ولی کارت ۰۱b مرز خواندن را
// به `number` برمی‌گرداند) — هیچ Decimal ای در مرز API نیست.
// فیچر «واحد واقعی اندازه‌گیری»: qtyهای زیر (outputQty، ProductionInputRow.qty، ...)
// همه مقدار **پایه** هستند (گرم/میلی‌لیتر/عدد) — برای نمایش با
// apps/bazaar/lib/units/format-item-qty.ts فرمت شوند.
import { computeMassBalance, type MassBalanceResult } from '@/lib/production/mass-balance'
export type ProductionStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED'

export const PRODUCTION_STATUS_LABEL: Record<ProductionStatus, string> = {
  DRAFT: 'پیش‌نویس',
  CONFIRMED: 'تأییدشده',
  CANCELLED: 'ابطال‌شده',
}

export interface ProductRef {
  id: string
  name: string
  sku?: string
  unit: string | null
  unitCode?: string | null
  /** فقط روی ورودی‌های ترکیب پر می‌شود (`RECIPE_INCLUDE`) — پیش‌نمایش بهای فرم تولید */
  currentUnitCost?: number | null
  purchasePrice?: number | null
  trackInventory?: boolean
  stockQty?: number | null
}

export interface ProductionInputRow {
  id: string
  productId: string
  qty: number
  /** اسنپ‌شات بهای ورودی در لحظهٔ مصرف — نه ارجاع زنده */
  unitCost: number
  amount: number
  /** موجودی سیستمی در لحظهٔ تأیید. null یعنی کالا trackInventory ندارد، نه «صفر» */
  stockQtyAtProduction: number | null
  /** دادهٔ خام دفتر مغایرت (فاز ۱۹) — تولید بلاک نشد، ولی کسری ثبت شد */
  shortageQty: number
  product?: ProductRef
}

export interface ProductionExpenseLineRow {
  id: string
  title: string
  amount: number
  expenseCategory?: { id: string; name: string; kind: string }
}

export interface ProductionOrderRow {
  id: string
  recipeId: string | null
  outputProductId: string
  /** مقدار **واقعی تولیدشده** */
  outputQty: number
  /** مقدار مورد انتظار — null یعنی «نامعلوم»، نه صفر */
  expectedOutputQty: number | null
  status: ProductionStatus
  producedAt: string
  /**
   * 🔴 عدد **دقیق و ممیزی‌پذیر**: Σ ورودی‌ها + Σ ردیف‌های هزینه.
   * `outputUnitCost × outputQty` عمداً لزوماً برابر این نیست — گرد کردن.
   */
  totalCost: number
  outputUnitCost: number
  note: string | null
  createdAt: string
  confirmedAt: string | null
  outputProduct?: ProductRef
  recipe?: { id: string; name: string } | null
  inputs: ProductionInputRow[]
  expenseLines?: ProductionExpenseLineRow[]
  createdBy?: { name: string }
}

export interface ProductionListResponse {
  success: true
  data: {
    items: ProductionOrderRow[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }
}

export interface ExpenseLinePayload {
  expenseCategoryId?: string | null
  categoryName?: string | null
  categoryStage?: 'PURCHASE' | 'PRODUCTION' | 'PACKAGING' | null
  title?: string | null
  amount: number
}

export interface ProductionPayload {
  recipeId?: string | null
  outputProductId: string
  outputQty: number
  expectedOutputQty?: number | null
  producedAt: string
  note?: string | null
  inputs: Array<{ productId: string; qty: number }>
  expenseLines?: ExpenseLinePayload[]
}

/** جمع ردیف‌های هزینهٔ یک سند — مشتق، هرگز ذخیره نمی‌شود */
export function expenseLinesTotal(row: ProductionOrderRow): number {
  return (row.expenseLines ?? []).reduce((sum, l) => sum + l.amount, 0)
}

/** جمع بهای ورودی‌ها — مشتق */
export function inputsTotal(row: ProductionOrderRow): number {
  return row.inputs.reduce((sum, i) => sum + i.amount, 0)
}

/**
 * انحراف خروجی و درصد بازده — **مشتق، هرگز ذخیره نمی‌شود** (دو منبع حقیقت نسازیم).
 * `null` یعنی «انتظار نامعلوم»، نه «انحراف صفر».
 */
export function outputYield(row: ProductionOrderRow): {
  varianceQty: number | null
  yieldPercent: number | null
} {
  if (row.expectedOutputQty == null || row.expectedOutputQty <= 0) {
    return { varianceQty: null, yieldPercent: null }
  }
  return {
    varianceQty: row.expectedOutputQty - row.outputQty,
    yieldPercent: Math.round((row.outputQty / row.expectedOutputQty) * 1000) / 10,
  }
}

/** آیا این سند کمبود ورودی داشته — دادهٔ خام فاز ۱۹ */
export function hasShortage(row: ProductionOrderRow): boolean {
  return row.inputs.some((i) => i.shortageQty > 0)
}

/**
 * «بررسی تراز تولید» (فیچر واحد واقعی) — مشتق، هرگز ذخیره نمی‌شود. `null` یعنی
 * غیرقابل‌مقایسه (ورودی‌ای نیست، یا بُعدها ناهمگون‌اند — وزن ← حجم).
 */
export function massBalance(row: ProductionOrderRow): MassBalanceResult | null {
  return computeMassBalance(
    row.inputs.map((i) => ({ qtyBase: i.qty, unitCode: i.product?.unitCode ?? null })),
    { qtyBase: row.outputQty, unitCode: row.outputProduct?.unitCode ?? null },
  )
}

export interface RecipeInputRow {
  id: string
  productId: string
  qty: number
  product?: ProductRef
}

/**
 * بازطراحی ۱۴۰۵/۰۶/۱۹: «فرمول» به «ترکیب محصول» تبدیل شد — ویژگی خودِ محصول، نه سند
 * مستقل و نام‌دار. `name` فقط برای ممیزی داخلی می‌ماند و در UI گرفته/نشان داده
 * نمی‌شود؛ `isActive` حذف شد چون با یکتایی روی `outputProductId` دیگر معنایی «ترکیب
 * جایگزین غیرفعال» وجود ندارد.
 */
export interface RecipeRow {
  id: string
  name: string | null
  outputProductId: string
  outputQty: number
  note: string | null
  outputProduct?: ProductRef
  inputs: RecipeInputRow[]
  _count?: { productionOrders: number }
}

/** ردیف فهرست صفحهٔ «ترکیب محصولات» — یک محصول قابل‌تولید + وضعیت ترکیبش */
export interface ProductCompositionRow {
  id: string
  name: string
  sku: string
  unit: string | null
  unitCode: string | null
  hasComposition: boolean
  recipe: RecipeRow | null
}

export interface RecipePayload {
  outputProductId: string
  outputQty: number
  note?: string | null
  inputs: Array<{ productId: string; qty: number }>
}
