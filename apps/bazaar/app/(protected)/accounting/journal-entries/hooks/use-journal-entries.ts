// فاز ۲۴ گام ۲ / کارت ۱۶ — هوک‌های واکشی اسناد حسابداری.
// Source: apps/bazaar/app/(protected)/accounting/fiscal-year/hooks/use-fiscal-years.ts (همان الگو)
'use client'

import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api-fetch'
import type {
  JournalEntryDetailResponse,
  JournalEntryListResponse,
  JournalEntryStatus,
} from '../types'

export const JOURNAL_ENTRIES_KEY = ['bazaar-journal-entries'] as const

export interface JournalEntryListParams {
  status?: JournalEntryStatus | ''
  fiscalYearId?: string
  q?: string
}

export function useJournalEntryList(params: JournalEntryListParams = {}) {
  const searchParams = new URLSearchParams()
  if (params.status) searchParams.set('status', params.status)
  if (params.fiscalYearId) searchParams.set('fiscalYearId', params.fiscalYearId)
  if (params.q) searchParams.set('q', params.q)

  const qs = searchParams.toString()
  const url = `/api/journal-entries${qs ? `?${qs}` : ''}`

  return useQuery({
    queryKey: [...JOURNAL_ENTRIES_KEY, params],
    queryFn: () => apiFetch<JournalEntryListResponse>(url),
    placeholderData: (prev) => prev,
  })
}

export function useJournalEntryDetail(id: string) {
  return useQuery({
    queryKey: [...JOURNAL_ENTRIES_KEY, 'detail', id],
    queryFn: () => apiFetch<JournalEntryDetailResponse>(`/api/journal-entries/${id}`),
    enabled: !!id,
  })
}
