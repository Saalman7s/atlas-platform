'use client'

import { useQuery } from '@tanstack/react-query'
import type { SettlementResponse } from '../types'

async function apiFetch<T>(url: string): Promise<T> {
  const res = await fetch(url)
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

export interface SettlementFilters {
  sponsorCompanyId: string | null
  exhibitionId: string | null
  from: string | null
  to: string | null
}

export function useSettlement(filters: SettlementFilters) {
  const params = new URLSearchParams()
  if (filters.sponsorCompanyId) params.set('sponsorCompanyId', filters.sponsorCompanyId)
  if (filters.exhibitionId) params.set('exhibitionId', filters.exhibitionId)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)

  return useQuery({
    queryKey: ['bazaar-settlement', filters],
    queryFn: () => apiFetch<SettlementResponse>(`/api/settlement?${params.toString()}`),
    placeholderData: (prev) => prev,
  })
}
