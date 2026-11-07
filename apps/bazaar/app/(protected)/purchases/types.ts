// فاز ۱۷ گام ۱ — شکل دادهٔ فاکتور خرید سمت کلاینت.
// مبالغ همه `number` ریال‌اند (Decimal(20,0) در دیتابیس) — هیچ Decimal ای در مرز API نیست.
export type PurchaseInvoiceStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED'
export type PaymentMethod = 'CASH' | 'CARD_TRANSFER' | 'CARD_READER'

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'نقدی',
  CARD_TRANSFER: 'کارت به کارت',
  CARD_READER: 'کارتخوان',
}

export interface PurchaseItemRow {
  id: string
  productId: string
  /** مقدار **پایه** (گرم/میلی‌لیتر/عدد) — برای نمایش با apps/bazaar/lib/units/catalog.ts فرمت شود */
  qty: number
  unitPrice: number
  amount: number
  discountAmount: number
  netAmount: number
  allocatedExpense: number
  landedUnitCost: number
  product?: { id: string; name: string; sku: string; unit: string | null; unitCode: string | null }
}

export interface PaymentOutRow {
  id: string
  amount: number
  method: PaymentMethod
  paidAt: string
  ref: string | null
  cardMask: string | null
  note: string | null
  paidByStakeholderId: string | null
  paidByStakeholder?: { id: string; name: string } | null
}

export interface CapitalMoveRow {
  id: string
  kind: string
  amount: number
  occurredAt: string
  note: string | null
  stakeholder?: { id: string; name: string }
}

/**
 * فاز ۱۷ گام ۳ بخش الف — ردیف هزینهٔ نوشته‌شده روی خودِ فاکتور.
 *
 * ⚠️ این یک جدول جدا نیست: هر ردیف یک `ExpenseDoc` با دستهٔ «هزینهٔ محصول» است که
 * ۱۰۰٪ به همین فاکتور تخصیص خورده. پس در گزارش هزینه‌ها **دقیقاً یک بار** دیده می‌شود.
 */
export interface PurchaseExpenseLineRow {
  id: string
  title: string
  amount: number
  expenseCategory?: { id: string; name: string; kind: string }
  allocations?: Array<{ purchaseInvoiceItemId: string | null; amount: number }>
}

export interface PurchaseInvoiceRow {
  id: string
  number: string
  supplierId: string
  supplierNumber: string | null
  invoiceDate: string
  /** مهلت تسویهٔ مانده — به هیچ «نوع فاکتور»ی گره نخورده */
  dueDate: string | null
  subtotal: number
  discount: number
  total: number
  status: PurchaseInvoiceStatus
  note: string | null
  createdAt: string
  confirmedAt: string | null
  supplier?: { id: string; name: string }
  items: PurchaseItemRow[]
  expenseLines?: PurchaseExpenseLineRow[]
  paymentsOut?: PaymentOutRow[]
  capitalMoves?: CapitalMoveRow[]
  createdBy?: { name: string }
}

export interface PurchaseListResponse {
  success: true
  data: {
    items: PurchaseInvoiceRow[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }
}

export interface PurchaseItemPayload {
  productId: string
  /** مقدار **نمایشی** (اعشاری، به واحد خودِ محصول) — سرور به واحد پایه تبدیل می‌کند */
  qty: number
  unitPrice: number
  discountAmount?: number
}

export interface PurchaseExpenseLinePayload {
  expenseCategoryId?: string | null
  categoryName?: string | null
  categoryStage?: 'PURCHASE' | 'PRODUCTION' | 'PACKAGING' | null
  title?: string | null
  amount: number
}

export interface PurchasePayload {
  supplierId: string
  supplierNumber?: string | null
  invoiceDate: string
  dueDate?: string | null
  discount?: number
  note?: string | null
  items: PurchaseItemPayload[]
  /**
   * ⚠️ نبودن (`undefined`) یعنی «دست نزن»، ولی آرایهٔ خالی یعنی «همه را پاک کن» —
   * این دو عمداً فرق دارند و فرم همیشه آرایه می‌فرستد.
   */
  expenseLines?: PurchaseExpenseLinePayload[]
}

/**
 * مجموع پرداختی‌های ثبت‌شدهٔ یک فاکتور.
 *
 * ⚠️ «مانده اعتباری» = `total − paidOutAmount(row)` و **هیچ‌جا ذخیره نمی‌شود** — همیشه
 * از همین‌جا مشتق می‌شود (اصلاح ۱۴۰۵/۰۶/۱۴: اعتباری یک نوع فاکتور نیست، یک مانده است).
 */
export function paidOutAmount(row: PurchaseInvoiceRow): number {
  return (row.paymentsOut ?? []).reduce((sum, p) => sum + p.amount, 0)
}

/** جمع ردیف‌های هزینهٔ روی خودِ فاکتور — مشتق، هرگز ذخیره نمی‌شود */
export function expenseLinesTotal(row: PurchaseInvoiceRow): number {
  return (row.expenseLines ?? []).reduce((sum, l) => sum + l.amount, 0)
}
