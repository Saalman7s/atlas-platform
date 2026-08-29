export type ShiftStatus = 'OPEN' | 'CLOSED'
export type PaymentMethod = 'CASH' | 'CARD_READER' | 'CARD_TRANSFER'

export interface ShiftUser { id: string; name: string }

export interface ShiftRow {
  id: string
  organizationId: string
  openedById: string
  openedAt: string
  closedById: string | null
  closedAt: string | null
  status: ShiftStatus
  openingCash: number
  countedCash: number | null
  expectedCash: number | null
  difference: number | null
  note: string | null
  openedBy?: ShiftUser
  closedBy?: ShiftUser | null
}

export interface PaymentBreakdownRow {
  method: PaymentMethod
  _sum: { amount: number | null }
  _count: { id: number }
}

export interface ShiftDetail {
  shift: ShiftRow
  paymentBreakdown: PaymentBreakdownRow[]
  invoiceCount: number
}
