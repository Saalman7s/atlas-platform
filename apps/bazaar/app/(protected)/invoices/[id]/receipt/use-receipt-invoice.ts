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
  /** اسنپ‌شات منبع تخفیف («جشنواره: …» / «تخفیف کالا» / «تخفیف دسته») — فیچر کمپین قیمت جشنواره */
  discountLabel: string | null
  /** فاز ۱۹: قلم اشانتیون مشتری — unitPrice=0، lineTotal=0 */
  isFreebie: boolean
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
  status: 'DRAFT' | 'CONFIRMED' | 'CANCELLED'
  createdAt: string
  confirmedAt: string | null
  customerName: string | null
  customerPhone: string | null
  subtotal: number
  /** تخفیف دستی اپراتور روی کل فاکتور */
  discount: number
  /** Σ تخفیف کالاها (از درصد دسته/محصول) — تا ۱۴۰۵/۰۶/۰۹ روی فیش اصلاً چاپ نمی‌شد */
  discountAmount: number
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
