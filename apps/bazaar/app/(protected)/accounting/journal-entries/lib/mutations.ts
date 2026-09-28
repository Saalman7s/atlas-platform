// فاز ۲۴ گام ۲ / کارت ۱۷ — mutationهای فرم/اقدام‌های سند حسابداری.
// Source: apps/bazaar/app/(protected)/accounting/chart-of-accounts/hooks/use-accounts.ts
// (الگوی useMutation + apiFetch + toast) — این فایل زیر lib/ است نه hooks/، چون hooks/
// همین پوشه مال کارت ۱۶ است (فقط GET با useJournalEntryList/useJournalEntryDetail).
//
// 🔴 پیام خطای سرور (از جمله ۴۲۲ تعادل/ماهیت) عیناً همان چیزی است که apiFetch در
// Error.message می‌گذارد — toast.error(err.message) آن را بی‌کم‌وکاست نشان می‌دهد،
// دقیقاً طبق بند «باید» کارت ۱۷.
'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type { JournalEntryStatus } from '@/lib/accounting/journal/status'
import { JOURNAL_ENTRIES_KEY } from '../hooks/use-journal-entries'
import type { JournalEntryDetailResponse } from '../types'
import { toJournalEntryApiPayload, type JournalEntryFormValues } from './validation'

function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: JOURNAL_ENTRIES_KEY })
}

export function useCreateJournalEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (values: JournalEntryFormValues) =>
      apiFetch<JournalEntryDetailResponse>(
        '/api/journal-entries',
        jsonBody('POST', toJournalEntryApiPayload(values)),
      ),
    onSuccess: () => {
      invalidateAll(qc)
      toast.success('سند با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateJournalEntry(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (values: JournalEntryFormValues) =>
      apiFetch<JournalEntryDetailResponse>(
        `/api/journal-entries/${id}`,
        jsonBody('PATCH', toJournalEntryApiPayload(values)),
      ),
    onSuccess: () => {
      invalidateAll(qc)
      toast.success('سند ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteJournalEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true; data: { id: string } }>(`/api/journal-entries/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidateAll(qc)
      toast.success('سند حذف شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

/** گذار وضعیت (ت۲۹) — دکمه‌های مجاز از canTransition (کارت ۱۳) در journal-entry-actions.tsx. */
export function useTransitionJournalEntryStatus(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (to: JournalEntryStatus) =>
      apiFetch<JournalEntryDetailResponse>(`/api/journal-entries/${id}/status`, jsonBody('POST', { to })),
    onSuccess: () => {
      invalidateAll(qc)
      toast.success('وضعیت سند تغییر کرد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

/** سند اصلاحی (ت۲۳) — فقط برای سند FINALIZED معنا دارد، سرور خودش ۴۰۹ می‌دهد وگرنه. */
export function useReverseJournalEntry(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () =>
      apiFetch<JournalEntryDetailResponse>(`/api/journal-entries/${id}/reverse`, jsonBody('POST', {})),
    onSuccess: () => {
      invalidateAll(qc)
      toast.success('سند اصلاحی ساخته شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
