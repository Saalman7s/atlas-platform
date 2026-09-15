'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'

export interface ShareListParams {
  page?: number
  limit?: number
  search?: string
  sortBy?: string
  sortOrder?: string
  identity?: string
}

export function useShareList(params: ShareListParams = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, String(v)) })
  return useQuery({
    queryKey: ['shares', params],
    queryFn: () => apiFetch(`/api/shares?${qs}`),
  })
}

export function useShareStats() {
  return useQuery({
    queryKey: ['shares', 'stats'],
    queryFn: () => apiFetch('/api/shares/stats'),
  })
}

export function useUpdateShareQuantity() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ personnelId, quantity }: { personnelId: string; quantity: number }) =>
      apiFetch(`/api/shares/${personnelId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shares'] })
      toast.success('تعداد سهام بروزرسانی شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
