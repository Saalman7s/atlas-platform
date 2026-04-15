'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'
import type {
  PurchaseRequestFormValues,
  PurchaseRequestPersonnelValues,
  PurchaseRequestSetTermsValues,
  PurchaseRequestRejectValues,
} from '@/lib/validations/introduction-request'

export interface PurchaseRequestListParams {
  page?: number
  limit?: number
  search?: string
  status?: string
  supplierId?: string
}

export function usePurchaseRequestList(params: PurchaseRequestListParams = {}) {
  const qs = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, String(v)) })
  return useQuery({
    queryKey: ['purchase-requests', params],
    queryFn: () => apiFetch(`/api/purchase-requests?${qs}`),
  })
}

export function usePurchaseRequest(id: string) {
  return useQuery({
    queryKey: ['purchase-requests', id],
    queryFn: () => apiFetch(`/api/purchase-requests/${id}`),
    enabled: !!id,
  })
}

export function usePurchaseRequestStats() {
  return useQuery({
    queryKey: ['purchase-requests', 'stats'],
    queryFn: () => apiFetch('/api/purchase-requests/stats'),
    staleTime: 60_000,
  })
}

export function useCreatePurchaseRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: PurchaseRequestFormValues | PurchaseRequestPersonnelValues) =>
      apiFetch('/api/purchase-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] })
      toast.success('درخواست خرید اعتباری با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useSetPurchaseTerms(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: PurchaseRequestSetTermsValues) =>
      apiFetch(`/api/purchase-requests/${id}/set-terms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] })
      qc.invalidateQueries({ queryKey: ['purchase-requests', id] })
      toast.success('شرایط خرید با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function usePersonnelConfirmPurchase(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiFetch(`/api/purchase-requests/${id}/personnel-confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmed: true }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] })
      qc.invalidateQueries({ queryKey: ['purchase-requests', id] })
      toast.success('خرید با موفقیت تأیید شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useRegisterDelivery(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiFetch(`/api/purchase-requests/${id}/delivery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delivered: true }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] })
      qc.invalidateQueries({ queryKey: ['purchase-requests', id] })
      toast.success('تحویل کالا با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeliveryConfirmPurchase(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiFetch(`/api/purchase-requests/${id}/delivery-confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmed: true }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] })
      qc.invalidateQueries({ queryKey: ['purchase-requests', id] })
      qc.invalidateQueries({ queryKey: ['installments'] })
      qc.invalidateQueries({ queryKey: ['credits'] })
      toast.success('تحویل کالا تأیید شد و اقساط ثبت گردید')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useRejectPurchaseRequest(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: PurchaseRequestRejectValues) =>
      apiFetch(`/api/purchase-requests/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] })
      qc.invalidateQueries({ queryKey: ['purchase-requests', id] })
      toast.success('درخواست رد/لغو شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeletePurchaseRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/purchase-requests/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] })
      toast.success('درخواست حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
