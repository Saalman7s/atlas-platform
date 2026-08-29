'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: unknown
  try { json = text ? JSON.parse(text) : {} } catch { throw new Error(`پاسخ نامعتبر از سرور (${res.status})`) }
  if (!res.ok) {
    const message = (json as { error?: string } | null)?.error ?? `خطای سرور (${res.status})`
    throw new Error(message)
  }
  return json as T
}

export interface ReturnItem {
  id: string
  salesReturnId: string
  invoiceItemId: string
  productId: string
  qty: number
  unitPrice: number
  lineTotal: number
  supplierId: string
  purchaseUnitCost: number
}

export interface SalesReturnRow {
  id: string
  organizationId: string
  number: string
  invoiceId: string
  status: 'DRAFT' | 'CONFIRMED' | 'CANCELLED'
  reason: string | null
  refundCustomer: number
  refundSponsor: number
  reversedDiscount: number
  eligibleAmount: number
  totalAmount: number
  createdById: string
  createdAt: string
  confirmedAt: string | null
  items: ReturnItem[]
  invoice?: { number: string; customerName: string | null; total: number }
}

export interface InvoiceItemRow {
  id: string
  productId: string
  productName: string
  unitPrice: number
  qty: number
  lineTotal: number
  discountAmount: number
  supplierId: string
  purchaseUnitCost: number
}

export interface InvoiceDetail {
  id: string
  number: string
  status: string
  customerName: string | null
  total: number
  customerAmount: number
  sponsorAmount: number
  discountAmount: number
  eligibleAmount: number
  beneficiaryId: string | null
  exhibitionId: string | null
  items: InvoiceItemRow[]
  salesReturns?: SalesReturnRow[]
}

export function useReturnList(params: { page: number; limit: number }) {
  const qs = new URLSearchParams({ page: String(params.page), limit: String(params.limit) })
  return useQuery({
    queryKey: ['bazaar-returns', params],
    queryFn: () => apiFetch<{ success: true; data: { items: SalesReturnRow[]; pagination: { total: number; totalPages: number } } }>(`/api/returns?${qs}`),
    placeholderData: (prev) => prev,
  })
}

export interface ReturnCreatePayload {
  invoiceId: string
  reason?: string
  items: { invoiceItemId: string; qty: number }[]
}

export function useCreateReturn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: ReturnCreatePayload) =>
      apiFetch<{ success: true; data: SalesReturnRow }>('/api/returns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-returns'] })
      qc.invalidateQueries({ queryKey: ['bazaar-invoices'] })
      toast.success('مرجوعی با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useInvoiceDetail(id: string | null) {
  return useQuery({
    queryKey: ['bazaar-invoice-detail', id],
    queryFn: () => apiFetch<{ success: true; data: InvoiceDetail }>(`/api/invoices/${id}`),
    enabled: !!id,
  })
}

export function useInvoiceSearch(params: { page: number; limit: number; status?: string }) {
  const qs = new URLSearchParams({ page: String(params.page), limit: String(params.limit), ...(params.status ? { status: params.status } : {}) })
  return useQuery({
    queryKey: ['bazaar-invoices', params],
    queryFn: () => apiFetch<{ success: true; data: { items: InvoiceDetail[]; pagination: { total: number } } }>(`/api/invoices?${qs}`),
    placeholderData: (prev) => prev,
  })
}

export function useCancelInvoice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/invoices/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-invoices'] })
      qc.invalidateQueries({ queryKey: ['bazaar-invoice-detail'] })
      toast.success('فاکتور ابطال شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
