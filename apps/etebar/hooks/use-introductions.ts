'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { IntroductionFormValues, IntroductionStatusChangeValues } from '@/lib/validations/introduction'

export interface IntroductionListParams {
  page?: number
  limit?: number
  search?: string
  status?: string
  sortBy?: string
  sortOrder?: string
}

async function apiFetch(url: string, options?: RequestInit) {
  const res = await fetch(url, options)
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطای ناشناخته')
  return json
}

export function useIntroductionList(params: IntroductionListParams = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value) qs.set(key, String(value))
  })

  return useQuery({
    queryKey: ['introductions', params],
    queryFn: () => apiFetch(`/api/introductions?${qs}`),
  })
}

export function useIntroductionStats() {
  return useQuery({
    queryKey: ['introductions', 'stats'],
    queryFn: () => apiFetch('/api/introductions/stats'),
    staleTime: 60_000,
  })
}

export function useIntroduction(id: string) {
  return useQuery({
    queryKey: ['introductions', id],
    queryFn: () => apiFetch(`/api/introductions/${id}`),
    enabled: !!id,
  })
}

export function useCreateIntroduction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: IntroductionFormValues) =>
      apiFetch('/api/introductions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['introductions'] })
      toast.success('معرفی‌نامه با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateIntroduction(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<IntroductionFormValues>) =>
      apiFetch(`/api/introductions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['introductions'] })
      qc.invalidateQueries({ queryKey: ['introductions', id] })
      toast.success('معرفی‌نامه ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateIntroductionStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: IntroductionStatusChangeValues & { id: string }) =>
      apiFetch(`/api/introductions/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['introductions'] })
      qc.invalidateQueries({ queryKey: ['introductions', variables.id] })
      toast.success('وضعیت معرفی‌نامه تغییر کرد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteIntroduction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/introductions/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['introductions'] })
      toast.success('معرفی‌نامه حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
