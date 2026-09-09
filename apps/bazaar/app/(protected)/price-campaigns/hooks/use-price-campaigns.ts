// Source: apps/bazaar/app/(protected)/categories/hooks/use-categories.ts (همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'
import type { PriceCampaignListResponse, PriceCampaignPayload, PriceCampaignRow } from '../types'

const LIST_KEY = ['bazaar-price-campaigns'] as const

export function usePriceCampaignList() {
  return useQuery({
    queryKey: LIST_KEY,
    queryFn: () => apiFetch<PriceCampaignListResponse>('/api/price-campaigns'),
    placeholderData: (prev) => prev,
  })
}

export function useCreatePriceCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: PriceCampaignPayload) =>
      apiFetch<{ success: true; data: PriceCampaignRow }>('/api/price-campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LIST_KEY })
      toast.success('کمپین ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdatePriceCampaign(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: PriceCampaignPayload) =>
      apiFetch<{ success: true; data: PriceCampaignRow }>(`/api/price-campaigns/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LIST_KEY })
      toast.success('کمپین ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeletePriceCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/price-campaigns/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: LIST_KEY })
      toast.success('کمپین حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
