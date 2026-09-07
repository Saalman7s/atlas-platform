// Source: apps/bazaar/app/(protected)/purchases/hooks/use-purchases.ts (الگوی صفحه‌بندی سمت سرور)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'
import type { SupplierApiPayload, SupplierUpdateInput } from '../lib/validation'
import type { SupplierListResponse, SupplierRow, SupplierStatusFilter } from '../types'

const ROOT_KEY = 'bazaar-suppliers-manage'

export interface SupplierListParams {
  page: number
  limit: number
  search: string
  status: SupplierStatusFilter
}

export function useSupplierList(params: SupplierListParams) {
  const sp = new URLSearchParams({ page: String(params.page), limit: String(params.limit) })
  if (params.search.trim()) sp.set('search', params.search.trim())
  if (params.status !== 'all') sp.set('status', params.status)

  return useQuery({
    queryKey: [ROOT_KEY, params],
    queryFn: () => apiFetch<SupplierListResponse>(`/api/suppliers?${sp.toString()}`),
    placeholderData: (prev) => prev,
  })
}

function useInvalidateSuppliers() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: [ROOT_KEY] })
    // کشوی «ساختن درجا»ی فرم محصول و import روی همین کلید کش می‌کنند
    qc.invalidateQueries({ queryKey: ['bazaar-suppliers'] })
  }
}

export function useCreateSupplier() {
  const invalidate = useInvalidateSuppliers()
  return useMutation({
    // POST همان findOrCreate قدیمی است (فقط name) — کشوی درجا به آن وابسته است و
    // دست‌نخورده ماند. بقیهٔ فیلدها با یک PATCH بلافاصله روی همان ردیف ثبت می‌شوند.
    mutationFn: async (payload: SupplierApiPayload) => {
      const created = await apiFetch<{ success: true; data: SupplierRow }>('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: payload.name }),
      })
      const { name: _name, ...rest } = payload
      return apiFetch<{ success: true; data: SupplierRow }>(`/api/suppliers/${created.data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(rest),
      })
    },
    onSuccess: () => {
      invalidate()
      toast.success('تأمین‌کننده ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateSupplier(id: string) {
  const invalidate = useInvalidateSuppliers()
  return useMutation({
    mutationFn: (data: SupplierUpdateInput) =>
      apiFetch<{ success: true; data: SupplierRow }>(`/api/suppliers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      invalidate()
      toast.success('تأمین‌کننده ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

// سوییچ سریع فعال/غیرفعال در فهرست — بدون باز کردن فرم ویرایش کامل
export function useToggleSupplierActive() {
  const invalidate = useInvalidateSuppliers()
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiFetch<{ success: true; data: SupplierRow }>(`/api/suppliers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      }),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err.message),
  })
}
