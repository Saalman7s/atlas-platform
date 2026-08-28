// Source: apps/bazaar/app/(protected)/brands/hooks/use-brands.ts (همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ExhibitionListResponse, SponsorCompanyRow, SponsorListResponse } from '../types'

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: unknown
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`پاسخ نامعتبر از سرور (${res.status})`)
  }
  if (!res.ok) {
    const message = (json as { error?: string } | null)?.error ?? `خطای سرور (${res.status})`
    throw new Error(message)
  }
  return json as T
}

export function useSponsorList() {
  return useQuery({
    queryKey: ['bazaar-sponsors'],
    queryFn: () => apiFetch<SponsorListResponse>('/api/sponsors'),
    placeholderData: (prev) => prev,
  })
}

export function useCreateSponsorCompany() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string }) =>
      apiFetch<{ success: true; data: SponsorCompanyRow }>('/api/sponsors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-sponsors'] })
      toast.success('شرکت پشتیبان ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useToggleSponsorCompany() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiFetch(`/api/sponsors/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bazaar-sponsors'] }),
    onError: (err: Error) => toast.error(err.message),
  })
}

export interface AgreementPayload {
  exhibitionId: string | null
  companyPercent: number
  discountPercent: number
  ceilingPerPerson: number
}

export function useCreateAgreement(sponsorCompanyId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: AgreementPayload) =>
      apiFetch(`/api/sponsors/${sponsorCompanyId}/agreements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-sponsors'] })
      toast.success('قرارداد ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useToggleAgreement(sponsorCompanyId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ agreementId, isActive }: { agreementId: string; isActive: boolean }) =>
      apiFetch(`/api/sponsors/${sponsorCompanyId}/agreements/${agreementId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bazaar-sponsors'] }),
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useExhibitionList() {
  return useQuery({
    queryKey: ['bazaar-exhibitions'],
    queryFn: () => apiFetch<ExhibitionListResponse>('/api/exhibitions'),
  })
}

export function useCreateExhibition() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { title: string; startDate: string; endDate: string }) =>
      apiFetch('/api/exhibitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-exhibitions'] })
      toast.success('نمایشگاه ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
