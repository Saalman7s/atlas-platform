// Source: apps/bazaar/app/(protected)/accounting/books/hooks/use-book-sets.ts (همان الگو)
// ت۲۴: مرکز هزینه دادهٔ پایه است — bookSetId ندارد، invalidate ساده‌تر است.
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CostCenterFormPayload } from '../lib/validation'
import type { CostCenterListResponse, CostCenterRow } from '../types'
import { apiFetch, jsonBody } from '@/lib/api-fetch'

export const COST_CENTERS_KEY = ['bazaar-cost-centers'] as const

export function useCostCenterList() {
  return useQuery({
    queryKey: COST_CENTERS_KEY,
    queryFn: () => apiFetch<CostCenterListResponse>('/api/cost-centers'),
    placeholderData: (prev) => prev,
  })
}

export function useCreateCostCenter() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CostCenterFormPayload) =>
      apiFetch<{ success: true; data: CostCenterRow }>('/api/cost-centers', jsonBody('POST', data)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: COST_CENTERS_KEY })
      toast.success('مرکز هزینه با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateCostCenter(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<CostCenterFormPayload>) =>
      apiFetch<{ success: true; data: CostCenterRow }>(
        `/api/cost-centers/${id}`,
        jsonBody('PATCH', data),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: COST_CENTERS_KEY })
      toast.success('مرکز هزینه ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteCostCenter() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<void>(`/api/cost-centers/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: COST_CENTERS_KEY })
      toast.success('مرکز هزینه حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

/** کنش سریع «فعال/غیرفعال‌کردن» بدون بازکردن فرم کامل */
export function useToggleCostCenterActive() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiFetch<{ success: true; data: CostCenterRow }>(
        `/api/cost-centers/${id}`,
        jsonBody('PATCH', { isActive }),
      ),
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: COST_CENTERS_KEY })
      toast.success(variables.isActive ? 'مرکز هزینه فعال شد' : 'مرکز هزینه غیرفعال شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
