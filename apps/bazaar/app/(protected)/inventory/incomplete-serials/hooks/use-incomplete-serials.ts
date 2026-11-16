// Source: apps/bazaar/app/(protected)/inventory/discrepancies/hooks/use-discrepancies.ts
// فاز ۲۷ کارت ۲۴ (Q36=الف) — هوک‌های «سریال‌های ناتمام».
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import {
  INCOMPLETE_SERIALS_ROOT_KEY,
  type CompleteSerialResponse,
  type IncompleteSerialsResponse,
} from '../types'

export function useIncompleteSerials(search: string) {
  const sp = new URLSearchParams()
  if (search) sp.set('search', search)
  return useQuery({
    queryKey: [INCOMPLETE_SERIALS_ROOT_KEY, 'list', search],
    queryFn: () =>
      apiFetch<IncompleteSerialsResponse>(`/api/batches/incomplete-serials?${sp.toString()}`),
    placeholderData: (prev) => prev,
  })
}

/**
 * 🔴 تکمیل سریال فقط ردیف پارتی را می‌نویسد. فاکتور فروش از لحظهٔ فروش قطعی است
 * (Q36) و این مسیر هیچ‌وقت به آن دست نمی‌زند — نه `batchId`، نه قیمت، نه وضعیت.
 */
export function useCompleteSerial() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: { id: string; batchNo: string }) =>
      apiFetch<CompleteSerialResponse>(
        `/api/batches/incomplete-serials/${vars.id}/complete`,
        jsonBody('POST', { batchNo: vars.batchNo }),
      ),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [INCOMPLETE_SERIALS_ROOT_KEY] })
      qc.invalidateQueries({ queryKey: ['batches'] })
      toast.success(`سریال «${res.data.batchNo}» ثبت شد — فاکتور دست‌نخورده ماند`)
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
