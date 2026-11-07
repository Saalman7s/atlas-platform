// Source: apps/bazaar/app/(protected)/stakeholders/hooks/use-stakeholders.ts (همان الگو)
// فاز ۱۷ گام ۵ — hook تنظیمات تقسیم سود (کارت ۱۱).
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type { ProfitShareSettingPayload, ProfitShareSettingResponse } from '../types'

const ROOT_KEY = 'bazaar-profit-share-settings'

function useInvalidateSettings() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [ROOT_KEY] })
}

export function useProfitShareSettings() {
  return useQuery({
    queryKey: [ROOT_KEY],
    queryFn: () => apiFetch<ProfitShareSettingResponse>('/api/profit-share-settings'),
    placeholderData: (prev) => prev,
  })
}

export function useUpdateProfitShareSettings() {
  const invalidate = useInvalidateSettings()
  return useMutation({
    mutationFn: (data: ProfitShareSettingPayload) =>
      apiFetch<ProfitShareSettingResponse>('/api/profit-share-settings', jsonBody('PUT', data)),
    onSuccess: () => {
      invalidate()
      toast.success('تنظیمات تقسیم سود ذخیره شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
