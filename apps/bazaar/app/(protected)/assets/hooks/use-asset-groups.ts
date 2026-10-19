// Source: apps/bazaar/app/(protected)/stakeholders/hooks/use-stakeholders.ts (همان الگو)
// فاز ۲۱ — هوک‌های کلاینت برای گروه‌های دارایی ثابت.
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import {
  ASSET_GROUPS_ROOT_KEY,
  type AssetGroupListResponse,
  type AssetGroupRow,
  type CreateAssetGroupPayload,
  type UpdateAssetGroupPayload,
} from '../types'

function useInvalidateAssetGroups() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [ASSET_GROUPS_ROOT_KEY] })
}

export function useAssetGroups(includeInactive = false) {
  return useQuery({
    queryKey: [ASSET_GROUPS_ROOT_KEY, 'list', includeInactive],
    queryFn: () =>
      apiFetch<AssetGroupListResponse>(`/api/asset-groups${includeInactive ? '?all=1' : ''}`),
    placeholderData: (prev) => prev,
  })
}

export function useCreateAssetGroup() {
  const invalidate = useInvalidateAssetGroups()
  return useMutation({
    mutationFn: (data: CreateAssetGroupPayload) =>
      apiFetch<{ success: true; data: AssetGroupRow }>('/api/asset-groups', jsonBody('POST', data)),
    onSuccess: () => {
      invalidate()
      toast.success('گروه دارایی ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateAssetGroup() {
  const invalidate = useInvalidateAssetGroups()
  return useMutation({
    mutationFn: ({ id, ...data }: UpdateAssetGroupPayload) =>
      apiFetch<{ success: true; data: AssetGroupRow }>(
        `/api/asset-groups/${id}`,
        jsonBody('PATCH', data),
      ),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteAssetGroup() {
  const invalidate = useInvalidateAssetGroups()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true }>(`/api/asset-groups/${id}`, jsonBody('DELETE', {})),
    onSuccess: () => {
      invalidate()
      toast.success('گروه دارایی حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
