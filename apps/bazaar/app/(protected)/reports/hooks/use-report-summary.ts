'use client'

import { useQuery } from '@tanstack/react-query'
import type { ReportSummaryResponse } from '../types'
import { apiFetch } from '@/lib/api-fetch'

export interface ReportRangeFilter {
  from: string
  to: string
}

export function useReportSummary(range: ReportRangeFilter) {
  const params = new URLSearchParams({ from: range.from, to: range.to })
  return useQuery({
    queryKey: ['bazaar-reports-summary', range],
    queryFn: () => apiFetch<ReportSummaryResponse>(`/api/reports/summary?${params.toString()}`),
    placeholderData: (prev) => prev,
  })
}
