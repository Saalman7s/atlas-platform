// Source: apps/bazaar/app/(protected)/accounting/books/hooks/use-book-sets.ts (فاز ۲۴ کارت ۴، همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { FiscalYearFormPayload } from '../lib/validation'
import type { FiscalYearListResponse, FiscalYearRow } from '../types'
import { apiFetch, jsonBody } from '@/lib/api-fetch'

export const FISCAL_YEARS_KEY = ['bazaar-fiscal-years'] as const

export function useFiscalYearList() {
  return useQuery({
    queryKey: FISCAL_YEARS_KEY,
    queryFn: () => apiFetch<FiscalYearListResponse>('/api/fiscal-years'),
    placeholderData: (prev) => prev,
  })
}

export function useCreateFiscalYear() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: FiscalYearFormPayload) =>
      apiFetch<{ success: true; data: FiscalYearRow }>('/api/fiscal-years', jsonBody('POST', data)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FISCAL_YEARS_KEY })
      toast.success('دورهٔ مالی با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

/** کنش سریع «انتخاب به‌عنوان دورهٔ جاری» — همان الگوی isDefault در کارت ۴، بدون فرم کامل. */
export function useSetCurrentFiscalYear() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true; data: FiscalYearRow }>(`/api/fiscal-years/${id}`, jsonBody('PATCH', { isActive: true })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: FISCAL_YEARS_KEY })
      toast.success('دورهٔ جاری تغییر کرد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
