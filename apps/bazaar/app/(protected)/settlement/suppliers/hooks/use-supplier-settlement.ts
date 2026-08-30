'use client'

import { useQuery } from '@tanstack/react-query'
import type { SupplierSettlementResponse } from '../types'
import { apiFetch } from '@/lib/api-fetch'

export interface SupplierSettlementFilters {
  supplierId: string | null
  exhibitionId: string | null
  from: string | null
  to: string | null
}

export function useSupplierSettlement(filters: SupplierSettlementFilters) {
  const params = new URLSearchParams()
  if (filters.supplierId) params.set('supplierId', filters.supplierId)
  if (filters.exhibitionId) params.set('exhibitionId', filters.exhibitionId)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)

  return useQuery({
    queryKey: ['bazaar-supplier-settlement', filters],
    queryFn: () => apiFetch<SupplierSettlementResponse>(`/api/settlement/suppliers?${params.toString()}`),
    placeholderData: (prev) => prev,
  })
}
