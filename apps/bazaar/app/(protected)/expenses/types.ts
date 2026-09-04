// فاز ۱۷ گام ۲ — هزینه و سرشکن.
export type ExpenseKind = 'PRODUCT_COST' | 'PERIOD_COST'

export interface ExpenseCategoryRow {
  id: string
  name: string
  kind: ExpenseKind
  isActive: boolean
}

export interface ExpenseAllocationRow {
  id: string
  amount: number
  purchaseInvoiceItem?: {
    id: string
    netAmount: number
    allocatedExpense: number
    landedUnitCost: number
    purchaseInvoice?: { id: string; number: string }
    product?: { id: string; name: string }
  }
}

export interface ExpenseDocRow {
  id: string
  title: string
  amount: number
  occurredAt: string
  note: string | null
  createdAt: string
  expenseCategory?: { id: string; name: string; kind: ExpenseKind }
  supplier?: { id: string; name: string } | null
  paymentsOut?: { id: string; amount: number }[]
  allocations?: ExpenseAllocationRow[]
  _count?: { allocations: number }
}

export interface ExpenseListResponse {
  success: true
  data: {
    items: ExpenseDocRow[]
    pagination: { page: number; limit: number; total: number; totalPages: number }
  }
}

export interface ExpensePayload {
  expenseCategoryId: string
  title: string
  amount: number
  occurredAt: string
  supplierId?: string | null
  note?: string | null
  targetPurchaseInvoiceIds?: string[]
}

export const EXPENSE_KIND_LABEL: Record<ExpenseKind, string> = {
  PRODUCT_COST: 'هزینهٔ محصول',
  PERIOD_COST: 'هزینهٔ دوره',
}

/** مجموع پرداختی‌های ثبت‌شدهٔ یک سند هزینه */
export function expensePaidAmount(row: ExpenseDocRow): number {
  return (row.paymentsOut ?? []).reduce((sum, p) => sum + p.amount, 0)
}
