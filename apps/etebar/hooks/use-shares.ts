'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'
import { useTranslation } from '@/hooks/useTranslation'

export interface ShareListParams {
  page?: number
  limit?: number
  search?: string
  sortBy?: string
  sortOrder?: string
  identity?: string
  profileComplete?: string
  profileConfirmed?: string
  province?: string
  city?: string
  workPlace?: string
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

export interface UpdateShareParams {
  personnelId: string
  quantity?: number
  /** §۶ تب «سهامداران»: ویرایش محل خدمت/سهام اولیه — متادیتای نمایشی، بدون اثر روی تاریخچهٔ خرید */
  workPlace?: string | null
  initialQuantity?: number | null
}

export function useUpdateShareQuantity() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  return useMutation({
    mutationFn: ({ personnelId, ...body }: UpdateShareParams) =>
      apiFetch(`/api/shares/${personnelId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shares'] })
      toast.success(t('shares.editDialog.saveSuccess'))
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
