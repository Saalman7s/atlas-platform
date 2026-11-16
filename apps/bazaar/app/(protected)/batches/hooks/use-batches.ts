// Source: apps/bazaar/app/(protected)/inventory/discrepancies/hooks/use-discrepancies.ts
// فاز ۲۷ کارت ۲۴ — هوک‌های کلاینت صفحه‌های پارتی.
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import {
  BATCHES_ROOT_KEY,
  UNKNOWN_BATCH_SPLIT_ENDPOINT,
  type NearExpiryResponse,
  type OpenTracingResponse,
  type ProductBatchesResponse,
  type SplitUnknownBatchRequest,
  type SplitUnknownBatchResponse,
} from '../types'

function useInvalidateBatches() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [BATCHES_ROOT_KEY] })
}

/** فهرست پارتی‌های یک کالا — به ترتیب FEFO، همان ترتیبی که صندوق مصرف می‌کند. */
export function useProductBatches(productId: string | null) {
  return useQuery({
    queryKey: [BATCHES_ROOT_KEY, 'product', productId ?? ''],
    queryFn: () => apiFetch<ProductBatchesResponse>(`/api/batches?productId=${productId}`),
    enabled: Boolean(productId),
  })
}

export function useNearExpiryBatches(params: {
  status?: 'NEAR_EXPIRY' | 'EXPIRED'
  search?: string
}) {
  const { status = 'NEAR_EXPIRY', search = '' } = params
  const sp = new URLSearchParams({ status })
  if (search) sp.set('search', search)
  return useQuery({
    queryKey: [BATCHES_ROOT_KEY, 'near-expiry', status, search],
    queryFn: () => apiFetch<NearExpiryResponse>(`/api/batches/near-expiry?${sp.toString()}`),
    placeholderData: (prev) => prev,
  })
}

/**
 * لحظهٔ Q34: کل موجودی فعلی کالا پارتی «نامعلوم (اولیه)» می‌شود. موجودی جابه‌جا
 * نمی‌شود و هیچ حرکت انباری ثبت نمی‌شود — این یک طبقه‌بندی است، نه یک حرکت.
 */
export function useOpenTracing() {
  const invalidate = useInvalidateBatches()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: { productId: string; mode: 'BATCH' | 'SERIAL' }) =>
      apiFetch<OpenTracingResponse>('/api/batches/open-tracing', jsonBody('POST', vars)),
    onSuccess: (res) => {
      invalidate()
      qc.invalidateQueries({ queryKey: ['products'] })
      toast.success(
        `ردیابی روشن شد — ${res.data.qty.toLocaleString('fa-IR')} به پارتی «نامعلوم (اولیه)» رفت`,
      )
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

/**
 * 🔴 تقسیم پارتی نامعلوم: این هوک **هیچ منطقی ندارد** و فقط به نقطهٔ پایانی نام‌دار
 * کارت ۲۲ POST می‌کند. پیام‌های خطا (دورهٔ بسته، شمارهٔ تکراری، مقدار نامعتبر)
 * همان‌طور که آن مسیر نوشته نمایش داده می‌شوند — این صفحه هیچ متن فارسی‌ای را
 * دوباره اختراع نمی‌کند.
 */
export function useSplitUnknownBatch() {
  const invalidate = useInvalidateBatches()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (vars: SplitUnknownBatchRequest) =>
      apiFetch<SplitUnknownBatchResponse>(
        UNKNOWN_BATCH_SPLIT_ENDPOINT,
        jsonBody('POST', vars),
      ),
    onSuccess: (res) => {
      invalidate()
      // تقسیم یک حرکت انبار است: کاردکس و موجودی کالا هم کهنه شده‌اند.
      qc.invalidateQueries({ queryKey: ['inventory'] })
      qc.invalidateQueries({ queryKey: ['products'] })
      toast.success(
        `تقسیم انجام شد — ${res.data.splitQty.toLocaleString('fa-IR')} به پارتی تازه رفت`,
      )
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
