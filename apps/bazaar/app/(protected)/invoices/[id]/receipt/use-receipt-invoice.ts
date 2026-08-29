'use client'

import { useQuery } from '@tanstack/react-query'

export type ReceiptPaymentMethod = 'CASH' | 'CARD_READER' | 'CARD_TRANSFER'

export interface ReceiptInvoiceItem {
  id: string
  productName: string
  unitPrice: number
  qty: number
  lineTotal: number
  discountAmount: number
}

export interface ReceiptPayment {
  id: string
  method: ReceiptPaymentMethod
  amount: number
  terminalRef: string | null
  cardMask: string | null
}

export interface ReceiptInvoice {
  number: string
  confirmedAt: string | null
  subtotal: number
  discount: number
  sponsorAmount: number
  customerAmount: number
  items: ReceiptInvoiceItem[]
  payments: ReceiptPayment[]
}

async function fetchReceiptInvoice(id: string): Promise<ReceiptInvoice> {
  const res = await fetch(`/api/invoices/${id}`)
  const text = await res.text()
  let json: unknown
  try { json = text ? JSON.parse(text) : {} } catch { throw new Error(`پاسخ نامعتبر (${res.status})`) }
  if (!res.ok) throw new Error((json as { error?: string })?.error ?? `خطای سرور (${res.status})`)
  return (json as { data: ReceiptInvoice }).data
}

export function useReceiptInvoice(id: string) {
  return useQuery({
    queryKey: ['bazaar-receipt-invoice', id],
    queryFn: () => fetchReceiptInvoice(id),
  })
}
