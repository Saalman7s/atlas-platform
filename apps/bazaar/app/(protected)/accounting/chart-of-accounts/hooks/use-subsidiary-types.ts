'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type { SubsidiaryTypeApiInput } from '../lib/validation'
import type { SubsidiaryTypeListResponse, SubsidiaryTypeRow } from '../types'

const KEY = 'bazaar-subsidiary-types'

export function useSubsidiaryTypes() {
  return useQuery({
    queryKey: [KEY],
    queryFn: () => apiFetch<SubsidiaryTypeListResponse>('/api/subsidiary-types'),
    placeholderData: (prev) => prev,
  })
}

/** افزودن سریع یک بُعد تفصیلی تازه از داخل فرم حساب — سازمانی که چهار بُعد پایه کافی‌اش نیست */
export function useCreateSubsidiaryType() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: SubsidiaryTypeApiInput) =>
      apiFetch<{ success: true; data: SubsidiaryTypeRow }>('/api/subsidiary-types', jsonBody('POST', data)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY] })
      toast.success('بُعد تفصیلی ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
