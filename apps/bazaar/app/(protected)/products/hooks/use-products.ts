// Source: apps/etebar/hooks/use-credits.ts (الگوی useQuery/useMutation + apiFetch)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ProductApiPayload } from '../lib/validation'
import type { ProductListResponse, ProductRow } from '../types'

// apps/bazaar/lib/api-fetch.ts هنوز ساخته نشده (اسکلت اپ، خارج از مالکیت این نشست) — نسخه‌ی محلی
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

export interface SupplierOption {
  id: string
  name: string
}

// فاز ۴ بند ۲: تأمین‌کننده اجباری روی فرم محصول — همان /api/suppliers که import هم استفاده می‌کند
export function useSupplierOptions() {
  return useQuery({
    queryKey: ['bazaar-suppliers'],
    queryFn: () => apiFetch<{ success: true; data: SupplierOption[] }>('/api/suppliers'),
  })
}

export interface ProductListParams {
  page: number
  limit: number
  search?: string
}

export function useProductList(params: ProductListParams) {
  const qs = new URLSearchParams()
  qs.set('page', String(params.page))
  qs.set('limit', String(params.limit))
  if (params.search) qs.set('search', params.search)

  return useQuery({
    queryKey: ['bazaar-products', params],
    queryFn: () => apiFetch<ProductListResponse>(`/api/products?${qs}`),
    placeholderData: (prev) => prev,
  })
}

export function useCreateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: ProductApiPayload) =>
      apiFetch<{ success: true; data: ProductRow }>('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-products'] })
      toast.success('محصول با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateProduct(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: ProductApiPayload) =>
      apiFetch<{ success: true; data: ProductRow }>(`/api/products/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-products'] })
      toast.success('محصول ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-products'] })
      toast.success('محصول حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
