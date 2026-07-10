'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'
import type { CreditFormValues, CreditStatusChangeValues } from '@/lib/validations/credit'

export interface CreditListParams {
  page?: number
  limit?: number
  search?: string
  status?: string
  creditType?: string
  noIntroduction?: string
  personnelId?: string
  sortBy?: string
  sortOrder?: string
}

export function useCreditList(params: CreditListParams = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, String(v)) })
  return useQuery({
    queryKey: ['credits', params],
    queryFn: () => apiFetch(`/api/credits?${qs}`),
  })
}

export function useCredit(id: string) {
  return useQuery({
    queryKey: ['credits', id],
    queryFn: () => apiFetch(`/api/credits/${id}`),
    enabled: !!id,
  })
}

export function useCreditStats() {
  return useQuery({
    queryKey: ['credits', 'stats'],
    queryFn: () => apiFetch('/api/credits/stats'),
    staleTime: 60_000,
  })
}

export function useCreateCredit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreditFormValues) =>
      apiFetch('/api/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['credits'] })
      toast.success('اعتبار با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateCredit(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<CreditFormValues>) =>
      apiFetch(`/api/credits/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['credits'] })
      qc.invalidateQueries({ queryKey: ['credits', id] })
      toast.success('اعتبار ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateCreditStatus(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: CreditStatusChangeValues) =>
      apiFetch(`/api/credits/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['credits'] })
      qc.invalidateQueries({ queryKey: ['credits', id] })
      toast.success('وضعیت اعتبار تغییر کرد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useBulkUpdateCreditStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { ids: string[]; status: string }) =>
      apiFetch('/api/credits/bulk-status', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['credits'] })
      const { updated, skipped } = res.data as { updated: number; skipped: number }
      if (skipped > 0) {
        toast.success(`${updated} مورد بروزرسانی شد، ${skipped} مورد به دلیل عدم امکان تغییر وضعیت رد شد`)
      } else {
        toast.success(`${updated} مورد بروزرسانی شد`)
      }
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteCredit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/credits/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['credits'] })
      toast.success('اعتبار حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
