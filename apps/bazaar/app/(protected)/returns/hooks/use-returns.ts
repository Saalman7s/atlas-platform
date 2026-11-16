'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'

export interface ReturnItem {
  id: string
  salesReturnId: string
  invoiceItemId: string
  productId: string
  qty: number
  unitPrice: number
  lineTotal: number
  // کارت ۲۴c: null یعنی مرجوعی قلم بی‌تأمین‌کننده (کالای خود فروشگاه، کارت ۲۴b) —
  // در هیچ تسویهٔ تأمین‌کننده‌ای شمرده نمی‌شود
  supplierId: string | null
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
  // کارت ۲۴b/۲۴c: null یعنی کالای بی‌تأمین‌کننده (کالای خود فروشگاه) — مرجوعی این قلم هم
  // مجاز است (app/api/returns/route.ts)، در تسویهٔ هیچ تأمین‌کننده‌ای شمرده نمی‌شود
  supplierId: string | null
  purchaseUnitCost: number
  // کارت ۲۱ (Q32=الف, Q37=الف): پارتی اصلی — فقط نمایشی (read-only). null یعنی فروش
  // بدون پارتی (قبل از فاز ۲۷ یا کلید خاموش). فقط وقتی featureTracing روشن است نشان
  // داده می‌شود (Q35=الف). batchNo از API invoice/[id] در حال حاضر برگشت نمی‌دهد چون
  // items: true فقط اسکالارها را شامل می‌شود — برای نمایش batchNo، route آن route
  // باید batch: { select: { batchNo: true, kind: true } } را در include اضافه کند.
  batchId: string | null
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
