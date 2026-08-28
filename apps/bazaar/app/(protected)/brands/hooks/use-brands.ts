// Source: apps/bazaar/app/categories/hooks/use-categories.ts (همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { BrandApiPayload } from '../lib/validation'
import type { BrandListResponse, BrandRow } from '../types'

// apps/bazaar/lib/api-fetch.ts هنوز ساخته نشده (خارج از مالکیت این نشست) — نسخه‌ی محلی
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

export function useBrandList() {
  return useQuery({
    queryKey: ['bazaar-brands'],
    queryFn: () => apiFetch<BrandListResponse>('/api/brands'),
    placeholderData: (prev) => prev,
  })
}

export function useCreateBrand() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: BrandApiPayload) =>
      apiFetch<{ success: true; data: BrandRow }>('/api/brands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-brands'] })
      toast.success('برند با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateBrand(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: BrandApiPayload) =>
      apiFetch<{ success: true; data: BrandRow }>(`/api/brands/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-brands'] })
      toast.success('برند ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteBrand() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/brands/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-brands'] })
      toast.success('برند حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
