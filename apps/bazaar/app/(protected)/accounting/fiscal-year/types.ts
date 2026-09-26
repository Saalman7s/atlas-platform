// Source: apps/bazaar/app/(protected)/accounting/books/types.ts (فاز ۲۴ کارت ۴، همان الگو)
export type FiscalYearStatus = 'OPEN' | 'CLOSED'

export interface FiscalYearRow {
  id: string
  organizationId: string
  bookSetId: string
  title: string
  // ISO — سرور همیشه میلادی برمی‌گرداند، نمایش جلالی وظیفهٔ کامپوننت است (toJalali)
  startDate: string
  endDate: string
  status: FiscalYearStatus
  closedAt: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface FiscalYearListResponse {
  success: true
  data: {
    items: FiscalYearRow[]
  }
}
