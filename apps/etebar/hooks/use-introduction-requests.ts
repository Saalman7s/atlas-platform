'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'
import type { IntroductionRequestFormValues, IntroductionRequestPersonnelValues, IntroductionRequestReviewValues } from '@/lib/validations/introduction-request'

export interface IntroductionRequestListParams {
  page?: number
  limit?: number
  search?: string
  status?: string
}

export function useIntroductionRequestList(params: IntroductionRequestListParams = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, String(v)) })
  return useQuery({
    queryKey: ['introduction-requests', params],
    queryFn: () => apiFetch(`/api/introduction-requests?${qs}`),
  })
}

export function useIntroductionRequest(id: string) {
  return useQuery({
    queryKey: ['introduction-requests', id],
    queryFn: () => apiFetch(`/api/introduction-requests/${id}`),
    enabled: !!id,
  })
}

export function useIntroductionRequestStats() {
  return useQuery({
    queryKey: ['introduction-requests', 'stats'],
    queryFn: () => apiFetch('/api/introduction-requests/stats'),
    staleTime: 60_000,
  })
}

export function useCreateIntroductionRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: IntroductionRequestFormValues | IntroductionRequestPersonnelValues) =>
      apiFetch('/api/introduction-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['introduction-requests'] })
      toast.success('درخواست معرفی‌نامه با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useReviewIntroductionRequest(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: IntroductionRequestReviewValues) =>
      apiFetch(`/api/introduction-requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['introduction-requests'] })
      qc.invalidateQueries({ queryKey: ['introduction-requests', id] })
      toast.success('وضعیت درخواست تغییر کرد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteIntroductionRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/introduction-requests/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['introduction-requests'] })
      toast.success('درخواست حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
