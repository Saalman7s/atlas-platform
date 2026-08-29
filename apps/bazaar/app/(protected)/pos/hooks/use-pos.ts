// Source: apps/bazaar/app/products/hooks/use-products.ts (الگوی useMutation + apiFetch محلی)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type {
  ActiveSponsorAgreement,
  BeneficiaryLookupResult,
  InvoiceRow,
  InvoiceStatus,
  NoBarcodeProduct,
  ProductLookupResult,
} from '../types'

// apps/bazaar/lib/api-fetch.ts هنوز مشترک نیست — نسخهٔ محلی، مطابق use-products.ts
async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: unknown
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`پاسخ نامعتبر از سرور (${res.status})`)
  }
  if (!res.ok) {
    const message = (json as { error?: string } | null)?.error ?? `خطای سرور (${res.status})`
    throw new Error(message)
  }
  return json as T
}

export function useProductLookup() {
  return useMutation({
    mutationFn: (barcode: string) =>
      apiFetch<{ success: true; data: ProductLookupResult }>(
        `/api/invoices/lookup?barcode=${encodeURIComponent(barcode)}`,
      ),
  })
}

export function useNoBarcodeProductSearch(query: string) {
  return useQuery({
    queryKey: ['bazaar-pos-no-barcode-search', query],
    queryFn: () =>
      apiFetch<{ success: true; data: NoBarcodeProduct[] }>(
        `/api/pos/product-search?q=${encodeURIComponent(query)}`,
      ),
    enabled: query.trim().length > 0,
  })
}

export interface CreateInvoicePayload {
  status: Extract<InvoiceStatus, 'DRAFT' | 'CONFIRMED'>
  items: Array<{ productId: string; qty: number; barcodeScanned: string | null }>
  exhibitionId?: string | null
  sponsorCompanyId?: string | null
  nationalId?: string | null
}

export function useActiveSponsors(exhibitionId: string | null) {
  return useQuery({
    queryKey: ['bazaar-pos-active-sponsors', exhibitionId],
    queryFn: () =>
      apiFetch<{ success: true; data: { items: ActiveSponsorAgreement[] } }>(
        `/api/sponsors/active?exhibitionId=${encodeURIComponent(exhibitionId!)}`,
      ),
    enabled: Boolean(exhibitionId),
  })
}

export function useBeneficiaryLookup(exhibitionId: string | null, sponsorCompanyId: string | null, nationalId: string) {
  return useQuery({
    queryKey: ['bazaar-pos-beneficiary-lookup', exhibitionId, sponsorCompanyId, nationalId],
    queryFn: () =>
      apiFetch<{ success: true; data: BeneficiaryLookupResult }>(
        `/api/sponsors/beneficiary-lookup?exhibitionId=${encodeURIComponent(exhibitionId!)}&sponsorCompanyId=${encodeURIComponent(sponsorCompanyId!)}&nationalId=${encodeURIComponent(nationalId)}`,
      ),
    enabled: Boolean(exhibitionId) && Boolean(sponsorCompanyId) && nationalId.trim().length > 0,
    retry: false,
  })
}

export function useCreateInvoice() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateInvoicePayload) =>
      apiFetch<{ success: true; data: InvoiceRow }>('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['bazaar-invoices'] })
      const label = res.data.status === 'DRAFT' ? 'پیش‌فاکتور' : 'فاکتور'
      // پیوست ۱ بند ۱-۵: یادآوری امضای فرم کاغذی، تکرارشده در پیام موفقیت
      if (res.data.sponsorAmount > 0) {
        toast.success(`${label} شمارهٔ ${res.data.number} ثبت شد — فرم کاغذی طرح را امضا بگیرید`)
      } else {
        toast.success(`${label} شمارهٔ ${res.data.number} ثبت شد`)
      }
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
