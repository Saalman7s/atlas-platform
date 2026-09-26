// Source: apps/bazaar/app/(protected)/brands/hooks/use-brands.ts (همان الگو) + الگوی
// isDefault/isActive جزئی از apps/bazaar/app/(protected)/settings/components/card-reader-terminals.tsx
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { BookSetFormPayload } from '../lib/validation'
import type { BookSetListResponse, BookSetRow } from '../types'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import { ACTIVE_BOOK_SET_KEY } from '@/components/layouts/layout-14/components/book-switcher'

export const BOOK_SETS_KEY = ['bazaar-book-sets'] as const

export function useBookSetList() {
  return useQuery({
    queryKey: BOOK_SETS_KEY,
    queryFn: () => apiFetch<BookSetListResponse>('/api/book-sets'),
    placeholderData: (prev) => prev,
  })
}

export function useCreateBookSet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: BookSetFormPayload) =>
      apiFetch<{ success: true; data: BookSetRow }>('/api/book-sets', jsonBody('POST', data)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: BOOK_SETS_KEY })
      qc.invalidateQueries({ queryKey: ACTIVE_BOOK_SET_KEY })
      toast.success('دفتر با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateBookSet(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: BookSetFormPayload) =>
      apiFetch<{ success: true; data: BookSetRow }>(`/api/book-sets/${id}`, jsonBody('PATCH', data)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: BOOK_SETS_KEY })
      qc.invalidateQueries({ queryKey: ACTIVE_BOOK_SET_KEY })
      toast.success('دفتر ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

/** کنش سریع «تعیین به‌عنوان پیش‌فرض» — بدون بازکردن فرم کامل ویرایش. */
export function useSetDefaultBookSet() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true; data: BookSetRow }>(`/api/book-sets/${id}`, jsonBody('PATCH', { isDefault: true })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: BOOK_SETS_KEY })
      qc.invalidateQueries({ queryKey: ACTIVE_BOOK_SET_KEY })
      toast.success('دفتر پیش‌فرض تغییر کرد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

/** کنش سریع «فعال/غیرفعال‌کردن» — حذف سخت نیست («مهم #۳» در pack). */
export function useToggleBookSetActive() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiFetch<{ success: true; data: BookSetRow }>(`/api/book-sets/${id}`, jsonBody('PATCH', { isActive })),
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: BOOK_SETS_KEY })
      qc.invalidateQueries({ queryKey: ACTIVE_BOOK_SET_KEY })
      toast.success(variables.isActive ? 'دفتر فعال شد' : 'دفتر غیرفعال شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
