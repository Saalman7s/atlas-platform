// Source: apps/bazaar/app/(protected)/stakeholders/hooks/use-stakeholders.ts — همان الگو
// (useQuery/useMutation، apiFetch/jsonBody از @/lib/api-fetch، یک ROOT_KEY، toast از sonner)
// طبق کارت ۰۹: «همین شکل را عیناً استفاده کن».
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type { PeriodCreateResponse, PeriodListResponse, PeriodPayload } from '../types'

const ROOT_KEY = 'bazaar-periods'

function useInvalidatePeriods() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [ROOT_KEY] })
}

export function usePeriodList() {
  return useQuery({
    queryKey: [ROOT_KEY, 'list'],
    queryFn: () => apiFetch<PeriodListResponse>('/api/periods'),
    placeholderData: (prev) => prev,
  })
}

export function useCreatePeriod() {
  const invalidate = useInvalidatePeriods()
  return useMutation({
    mutationFn: (data: PeriodPayload) =>
      apiFetch<PeriodCreateResponse>('/api/periods', jsonBody('POST', data)),
    onSuccess: () => {
      invalidate()
      toast.success('دورهٔ مالی ساخته شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
