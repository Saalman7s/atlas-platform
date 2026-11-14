// Source: apps/bazaar/app/products/hooks/use-products.ts (الگوی useQuery/useMutation + apiFetch)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CategoryApiPayload } from '../lib/validation'
import type { CategoryListResponse, CategoryRow, SubtreeCounts, SubtreeCountsResponse } from '../types'
import { apiFetch } from '@/lib/api-fetch'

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
    mutationFn: (data: CategoryApiPayload & { confirmRelocateItems?: boolean }) =>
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
    mutationFn: (data: Partial<CategoryApiPayload> & { isActive?: boolean }) =>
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

/** Q17-ج: تغییر والد از طریق move API — PATCH پشتیبانی نمی‌کند */
export function useMoveCategory(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (newParentId: string | null) =>
      apiFetch<{ success: true }>(`/api/categories/${id}/move`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newParentId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-categories'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

/** Q3=ب: واکشی تعداد زیرگروه‌ها و کالاهای زیردرخت برای صفحهٔ تأیید جابه‌جایی. */
export async function fetchSubtreeCounts(id: string): Promise<SubtreeCounts> {
  const res = await apiFetch<SubtreeCountsResponse>(`/api/categories/${id}/subtree`)
  return res.data
}

/** Q40=ج: انتقال کالاهای یک گروه به گروه دیگر و غیرفعال‌کردن منبع */
export function useTransferItems() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sourceId, targetCategoryId }: { sourceId: string; targetCategoryId: string }) =>
      apiFetch<{ success: true; data: { movedCount: number } }>(
        `/api/categories/${sourceId}/transfer-items`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetCategoryId }),
        },
      ),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['bazaar-categories'] })
      toast.success(`${res.data.movedCount} کالا با موفقیت منتقل شد و گروه غیرفعال شد`)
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
