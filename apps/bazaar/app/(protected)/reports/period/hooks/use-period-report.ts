// Source: apps/bazaar/app/(protected)/reports/hooks/use-report-summary.ts — همان الگو
// فاز ۱۷ گام ۵ — هوک GET /api/reports/period (کارت ۱۲).
// 🔴 هیچ mutation نیست — فقط خواندن (BRIEF ت۷).
'use client'

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-fetch'
import type { PeriodPLReportResponse } from '@/app/(protected)/periods/types'

export type PeriodReportMode = 'quarterly' | 'monthly'

export interface PeriodReportFilter {
  jalaliYear: number
  mode: PeriodReportMode
  /** فصل ۱..۴ — فقط وقتی mode === 'quarterly' */
  quarter?: number
  /** ماه ۱..۱۲ — فقط وقتی mode === 'monthly' */
  month?: number
}

export function usePeriodReport(filter: PeriodReportFilter) {
  const params = new URLSearchParams({ jalaliYear: String(filter.jalaliYear) })
  if (filter.mode === 'quarterly' && filter.quarter != null) {
    params.set('quarter', String(filter.quarter))
  } else if (filter.mode === 'monthly' && filter.month != null) {
    params.set('month', String(filter.month))
  }

  // queryKey شامل همهٔ پارامترهای مؤثر — هر تغییر کشِ قبلی را باطل می‌کند
  const enabled =
    filter.mode === 'quarterly' ? filter.quarter != null : filter.month != null

  return useQuery({
    queryKey: ['bazaar-period-report', filter.jalaliYear, filter.mode, filter.quarter, filter.month],
    queryFn: () => apiFetch<PeriodPLReportResponse>(`/api/reports/period?${params.toString()}`),
    enabled,
    placeholderData: (prev) => prev,
  })
}
