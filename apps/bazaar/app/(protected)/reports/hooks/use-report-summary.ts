'use client'

import { useQuery } from '@tanstack/react-query'
import type { ReportSummaryResponse } from '../types'

async function apiFetch<T>(url: string): Promise<T> {
  const res = await fetch(url)
  const text = await res.text()
  let json: unknown
  try { json = text ? JSON.parse(text) : {} } catch { throw new Error(`پاسخ نامعتبر از سرور (${res.status})`) }
  if (!res.ok) throw new Error((json as { error?: string })?.error ?? `خطای سرور (${res.status})`)
  return json as T
}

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
