// فاز ۲۴ گام ۳ / کارت ۲۸ — هوک‌های کلاینت موتور گزارش (ت۴۶).
// Source: apps/bazaar/app/(protected)/accounting/journal-entries/hooks/use-journal-entries.ts
//   (شکل useQuery + apiFetch + jsonBody)
'use client'

import { useQuery } from '@tanstack/react-query'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type { ReportColumnSpec, ReportParameterSpec, ReportResult } from '@/lib/accounting/report/types'

/** شکل هر آیتم در پاسخ GET /api/accounting/reports (کارت ۲۷). */
export interface ReportDefinitionItem {
  id: string
  key: string
  title: string
  description: string | null
  isSystem: boolean
  parameters: ReportParameterSpec[]
  columns: ReportColumnSpec[]
}

export interface ReportDefinitionsResponse {
  success: true
  data: { items: ReportDefinitionItem[] }
}

export interface ReportRunResponse {
  success: true
  data: ReportResult
}

/** ردیف‌های نمایشی متادیتا — چینش ثابت، برچسب فارسی، بدون نام ستون/مفهوم حسابداری. */
export interface MetaDisplayItem {
  label: string
  value: string
}

/**
 * `ReportMeta` را به فهرست ردیف‌های نمایشی تبدیل می‌کند.
 * این تابع خارج از `components/reports/**` قرار دارد تا کامپوننت‌های رندر
 * از نام فیلدهای خاص meta بی‌خبر بمانند (رول ت۴۶).
 */
export function buildMetaDisplayItems(meta: import('@/lib/accounting/report/types').ReportMeta): MetaDisplayItem[] {
  const items: MetaDisplayItem[] = []
  if (meta.unit) items.push({ label: 'واحد', value: meta.unit })
  if (meta.book) items.push({ label: 'دفتر', value: meta.book })
  if (meta.dateRange) items.push({ label: 'بازه', value: meta.dateRange })
  if (meta.level) items.push({ label: 'سطح', value: meta.level })
  if (meta.columnSet) items.push({ label: 'ستون‌ها', value: meta.columnSet })
  if (meta.statuses) items.push({ label: 'مبنا', value: meta.statuses })
  items.push({ label: 'ردیف', value: meta.rowCount.toLocaleString('fa-IR') })
  return items
}

export const REPORT_DEFINITIONS_QUERY_KEY = ['bazaar-report-definitions'] as const

/** فهرست تعریف‌های در دسترس سازمان فعال. */
export function useReportDefinitions() {
  return useQuery({
    queryKey: [...REPORT_DEFINITIONS_QUERY_KEY],
    queryFn: () => apiFetch<ReportDefinitionsResponse>('/api/accounting/reports'),
    staleTime: 5 * 60 * 1000,
  })
}

/** اجرای یک گزارش با پارامترهای داده‌شده (POST). هر تغییر پارامتر، کوئری را دوباره اجرا می‌کند. */
export function useRunReport(key: string, params: Record<string, unknown>) {
  return useQuery({
    queryKey: ['bazaar-report-run', key, params] as const,
    queryFn: () =>
      apiFetch<ReportRunResponse>(
        `/api/accounting/reports/${key}/run`,
        jsonBody('POST', params),
      ),
    enabled: !!key,
    placeholderData: (prev) => prev,
  })
}
