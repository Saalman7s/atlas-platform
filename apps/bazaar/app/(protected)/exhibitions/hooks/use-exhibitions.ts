// Source: apps/bazaar/app/(protected)/sponsors/hooks/use-sponsors.ts (همان الگو)
//
// ⚠️ کلید کش عمداً با `useExhibitionList` در `sponsors/hooks/use-sponsors.ts` یکی است
// (`bazaar-exhibitions`) ولی این‌جا با `?all=1` غیرفعال‌ها را هم می‌گیرد، پس کلیدش پسوند
// دارد. نوشتن‌ها هر دو کلید را باطل می‌کنند تا انتخابگرِ نمایشگاه در تنظیمات و در قرارداد
// پشتیبان بلافاصله نمایشگاه تازه‌ساخته را ببیند.
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'
import type { ExhibitionListResponse, ExhibitionPayload, ExhibitionRow } from '../types'

const LIST_KEY = ['bazaar-exhibitions', 'all'] as const

function useInvalidateExhibitions() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['bazaar-exhibitions'] })
  }
}

export function useExhibitionsAll() {
  return useQuery({
    queryKey: LIST_KEY,
    queryFn: () => apiFetch<ExhibitionListResponse>('/api/exhibitions?all=1'),
    placeholderData: (prev) => prev,
  })
}

export function useCreateExhibition() {
  const invalidate = useInvalidateExhibitions()
  return useMutation({
    mutationFn: (data: ExhibitionPayload) =>
      apiFetch<{ success: true; data: ExhibitionRow }>('/api/exhibitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      invalidate()
      toast.success('نمایشگاه ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateExhibition() {
  const invalidate = useInvalidateExhibitions()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<ExhibitionPayload> & { id: string; isActive?: boolean }) =>
      apiFetch<{ success: true; data: ExhibitionRow }>(`/api/exhibitions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err.message),
  })
}
