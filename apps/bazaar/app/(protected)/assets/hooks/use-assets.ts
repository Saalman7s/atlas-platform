// Source: apps/bazaar/app/(protected)/stakeholders/hooks/use-stakeholders.ts (همان الگو)
// فاز ۲۱ — هوک‌های کلاینت برای دفتر دارایی ثابت.
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import {
  ASSETS_ROOT_KEY,
  type AssetListResponse,
  type AssetRow,
  type CreateAssetPayload,
  type UpdateAssetPayload,
} from '../types'

export interface AssetListParams {
  page?: number
  limit?: number
  q?: string
  assetGroupId?: string | null
  status?: 'ACTIVE' | 'DISPOSED' | null
}

function useInvalidateAssets() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [ASSETS_ROOT_KEY] })
}

export function useAssets(params: AssetListParams = {}) {
  const { page = 1, limit = 20, q = '', assetGroupId, status } = params
  const sp = new URLSearchParams()
  sp.set('page', String(page))
  sp.set('limit', String(limit))
  if (q) sp.set('q', q)
  if (assetGroupId) sp.set('assetGroupId', assetGroupId)
  if (status) sp.set('status', status)

  return useQuery({
    queryKey: [ASSETS_ROOT_KEY, 'list', page, limit, q, assetGroupId ?? '', status ?? ''],
    queryFn: () => apiFetch<AssetListResponse>(`/api/assets?${sp.toString()}`),
    placeholderData: (prev) => prev,
  })
}

export function useCreateAsset() {
  const invalidate = useInvalidateAssets()
  return useMutation({
    mutationFn: (data: CreateAssetPayload) =>
      apiFetch<{ success: true; data: AssetRow }>('/api/assets', jsonBody('POST', data)),
    onSuccess: () => {
      invalidate()
      toast.success('دارایی ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateAsset() {
  const invalidate = useInvalidateAssets()
  return useMutation({
    mutationFn: ({ id, ...data }: UpdateAssetPayload) =>
      apiFetch<{ success: true; data: AssetRow }>(`/api/assets/${id}`, jsonBody('PATCH', data)),
    onSuccess: () => {
      invalidate()
      toast.success('دارایی به‌روز شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteAsset() {
  const invalidate = useInvalidateAssets()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/assets/${id}`, jsonBody('DELETE', {})),
    onSuccess: () => {
      invalidate()
      toast.success('دارایی حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
