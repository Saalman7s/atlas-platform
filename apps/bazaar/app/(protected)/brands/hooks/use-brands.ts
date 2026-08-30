// Source: apps/bazaar/app/categories/hooks/use-categories.ts (همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { BrandApiPayload } from '../lib/validation'
import type { BrandListResponse, BrandRow } from '../types'
import { apiFetch } from '@/lib/api-fetch'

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
