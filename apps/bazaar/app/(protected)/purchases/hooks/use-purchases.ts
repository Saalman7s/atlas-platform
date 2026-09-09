// Source: apps/bazaar/app/(protected)/invoices/hooks/use-invoices.ts (همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type { PurchaseInvoiceRow, PurchaseListResponse, PurchasePayload } from '../types'

const ROOT_KEY = 'bazaar-purchase-invoices'

function useInvalidatePurchases() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: [ROOT_KEY] })
    // تأیید فاکتور خرید موجودی و دفتر سرمایه را هم تکان می‌دهد — اگر این دو باطل نشوند،
    // کاردکس و مانده سرمایه تا رفرش دستی عدد قدیمی نشان می‌دهند
    qc.invalidateQueries({ queryKey: ['bazaar-inventory'] })
    qc.invalidateQueries({ queryKey: ['bazaar-stakeholders'] })
  }
}

export interface PurchaseListParams {
  page: number
  limit: number
  q: string
  status: string | null
  /** فقط فاکتورهایی که هنوز مانده دارند — وضعیت مشتق، نه ستون */
  unpaidOnly: boolean
  supplierId: string | null
}

export function usePurchaseList(params: PurchaseListParams) {
  const search = new URLSearchParams({
    page: String(params.page),
    limit: String(params.limit),
  })
  if (params.q.trim()) search.set('q', params.q.trim())
  if (params.status) search.set('status', params.status)
  if (params.unpaidOnly) search.set('unpaid', '1')
  if (params.supplierId) search.set('supplierId', params.supplierId)

  return useQuery({
    queryKey: [ROOT_KEY, 'list', params],
    queryFn: () => apiFetch<PurchaseListResponse>(`/api/purchase-invoices?${search.toString()}`),
    placeholderData: (prev) => prev,
  })
}

export function usePurchaseInvoice(id: string | null) {
  return useQuery({
    queryKey: [ROOT_KEY, 'one', id],
    queryFn: () => apiFetch<{ success: true; data: PurchaseInvoiceRow }>(`/api/purchase-invoices/${id}`),
    enabled: Boolean(id),
  })
}

export function useCreatePurchase() {
  const invalidate = useInvalidatePurchases()
  return useMutation({
    mutationFn: (data: PurchasePayload) =>
      apiFetch<{ success: true; data: PurchaseInvoiceRow }>('/api/purchase-invoices', jsonBody('POST', data)),
    onSuccess: () => {
      invalidate()
      toast.success('فاکتور خرید ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdatePurchase() {
  const invalidate = useInvalidatePurchases()
  return useMutation({
    mutationFn: ({ id, ...data }: PurchasePayload & { id: string }) =>
      apiFetch<{ success: true; data: PurchaseInvoiceRow }>(
        `/api/purchase-invoices/${id}`,
        jsonBody('PATCH', data),
      ),
    onSuccess: () => {
      invalidate()
      toast.success('فاکتور خرید به‌روزرسانی شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useConfirmPurchase() {
  const invalidate = useInvalidatePurchases()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true; data: PurchaseInvoiceRow }>(`/api/purchase-invoices/${id}/confirm`, {
        method: 'POST',
      }),
    onSuccess: () => {
      invalidate()
      toast.success('فاکتور تأیید شد — موجودی کالاها افزایش یافت')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeletePurchase() {
  const invalidate = useInvalidatePurchases()
  return useMutation({
    // force=true هم پرداخت‌های ثبت‌شده روی این پیش‌نویس را حذف می‌کند — سرور بدون آن با
    // ۴۰۹ روشن رد می‌کند تا پرداخت بی‌صاحب نماند (سند بند «ابطال پیش‌نویسِ دارای پرداخت»)
    mutationFn: ({ id, force }: { id: string; force?: boolean }) =>
      apiFetch<{ success: true }>(
        `/api/purchase-invoices/${id}${force ? '?force=1' : ''}`,
        { method: 'DELETE' },
      ),
    onSuccess: () => {
      invalidate()
      toast.success('فاکتور پیش‌نویس حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useSuppliers() {
  return useQuery({
    queryKey: ['bazaar-suppliers'],
    queryFn: () => apiFetch<{ success: true; data: { id: string; name: string }[] }>('/api/suppliers'),
  })
}

export interface PaymentOutPayload {
  purchaseInvoiceId?: string | null
  expenseDocId?: string | null
  amount: number
  method: 'CASH' | 'CARD_TRANSFER' | 'CARD_READER'
  paidAt: string
  paidByStakeholderId?: string | null
  ref?: string | null
  cardMask?: string | null
  note?: string | null
}

export function useCreatePaymentOut() {
  const invalidate = useInvalidatePurchases()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: PaymentOutPayload) =>
      apiFetch<{ success: true; data: unknown }>('/api/payments-out', jsonBody('POST', data)),
    onSuccess: () => {
      invalidate()
      qc.invalidateQueries({ queryKey: ['bazaar-expenses'] })
      toast.success('پرداخت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export type PaymentOutUpdatePayload = Partial<
  Pick<PaymentOutPayload, 'amount' | 'method' | 'paidAt' | 'paidByStakeholderId' | 'ref' | 'cardMask' | 'note'>
>

export function useUpdatePaymentOut() {
  const invalidate = useInvalidatePurchases()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: PaymentOutUpdatePayload & { id: string }) =>
      apiFetch<{ success: true; data: unknown }>(`/api/payments-out/${id}`, jsonBody('PATCH', data)),
    onSuccess: () => {
      invalidate()
      qc.invalidateQueries({ queryKey: ['bazaar-expenses'] })
      toast.success('پرداخت به‌روزرسانی شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeletePaymentOut() {
  const invalidate = useInvalidatePurchases()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch<{ success: true }>(`/api/payments-out/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidate()
      qc.invalidateQueries({ queryKey: ['bazaar-expenses'] })
      toast.success('پرداخت حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
