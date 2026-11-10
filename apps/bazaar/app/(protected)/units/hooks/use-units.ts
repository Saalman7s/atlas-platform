// Source: apps/bazaar/app/(protected)/brands/hooks/use-brands.ts (همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { UnitApiPostInput, UnitApiPatchInput } from '../lib/validation'
import type { UnitListResponse, UnitRow } from '../types'
import { apiFetch } from '@/lib/api-fetch'

export function useUnitList() {
  return useQuery({
    queryKey: ['bazaar-units'],
    queryFn: () => apiFetch<UnitListResponse>('/api/units'),
    placeholderData: (prev) => prev,
  })
}

export function useCreateUnit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: UnitApiPostInput) =>
      apiFetch<{ success: true; data: UnitRow }>('/api/units', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-units'] })
      toast.success('واحد با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateUnit(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: UnitApiPatchInput) =>
      apiFetch<{ success: true; data: UnitRow }>(`/api/units/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-units'] })
      toast.success('واحد ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteUnit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/units/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-units'] })
      toast.success('واحد حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
