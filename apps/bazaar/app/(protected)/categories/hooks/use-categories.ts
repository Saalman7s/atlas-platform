// Source: apps/bazaar/app/products/hooks/use-products.ts (الگوی useQuery/useMutation + apiFetch)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CategoryApiPayload } from '../lib/validation'
import type { CategoryListResponse, CategoryRow } from '../types'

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

export function useCategoryList() {
  return useQuery({
    queryKey: ['bazaar-categories'],
    queryFn: () => apiFetch<CategoryListResponse>('/api/categories'),
    placeholderData: (prev) => prev,
  })
}

export function useCreateCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CategoryApiPayload) =>
      apiFetch<{ success: true; data: CategoryRow }>('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-categories'] })
      toast.success('دسته‌بندی با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateCategory(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CategoryApiPayload) =>
      apiFetch<{ success: true; data: CategoryRow }>(`/api/categories/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-categories'] })
      toast.success('دسته‌بندی ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-categories'] })
      toast.success('دسته‌بندی حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
