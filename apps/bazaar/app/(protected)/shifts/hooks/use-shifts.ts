'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ShiftDetail, ShiftRow } from '../types'

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: unknown
  try { json = text ? JSON.parse(text) : {} } catch { throw new Error(`پاسخ نامعتبر (${res.status})`) }
  if (!res.ok) throw new Error((json as { error?: string })?.error ?? `خطای سرور (${res.status})`)
  return json as T
}

export const ACTIVE_SHIFT_KEY = ['bazaar-shift-active']

export function useActiveShift() {
  return useQuery({
    queryKey: ACTIVE_SHIFT_KEY,
    queryFn: () => apiFetch<{ success: true; data: ShiftRow | null }>('/api/shifts/active'),
    staleTime: 30_000,
  })
}

export function useShifts(page = 1) {
  return useQuery({
    queryKey: ['bazaar-shifts', page],
    queryFn: () =>
      apiFetch<{ success: true; data: { items: ShiftRow[]; pagination: { total: number; totalPages: number } } }>(
        `/api/shifts?page=${page}&limit=20`,
      ),
  })
}

export function useShiftDetail(id: string | null) {
  return useQuery({
    queryKey: ['bazaar-shift-detail', id],
    queryFn: () => apiFetch<{ success: true; data: ShiftDetail }>(`/api/shifts/${id}`),
    enabled: Boolean(id),
  })
}

export function useOpenShift() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (openingCash: number) =>
      apiFetch<{ success: true; data: ShiftRow }>('/api/shifts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ openingCash }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ACTIVE_SHIFT_KEY })
      qc.invalidateQueries({ queryKey: ['bazaar-shifts'] })
      toast.success('شیفت با موفقیت باز شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useCloseShift() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, countedCash, note }: { id: string; countedCash: number; note?: string }) =>
      apiFetch<{ success: true; data: ShiftRow }>(`/api/shifts/${id}/close`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ countedCash, note }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ACTIVE_SHIFT_KEY })
      qc.invalidateQueries({ queryKey: ['bazaar-shifts'] })
      toast.success('شیفت با موفقیت بسته شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
