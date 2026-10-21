// فاز ۲۱ — هوک‌های صفحهٔ جزئیات دارایی ثابت (کارت ۱۱).
//
// الگو: apps/bazaar/app/(protected)/periods/[id]/hooks/use-period-detail.ts
// — useQuery/useMutation، apiFetch/jsonBody، toast از sonner، invalidation از root key.
//
// 🔴 نکتهٔ schema: GET /api/assets/[id] (کارت ۰۶) فعلاً `run.jalaliYear/jalaliMonth`
// را داخل depreciationEntries برنمی‌گرداند (select تنها id/runId/amount/openingBookValue/
// closingBookValue می‌گیرد). تا زمانی که کارت ۰۶ `include: { run: { select: { jalaliYear, jalaliMonth } } }`
// را اضافه نکند، ستون ماه در جدول استهلاک «—» نشان می‌دهد.
// این یک‌خطی خارج از مالکیت کارت ۱۱ است — در گزارش ذکر شده.
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import { ASSETS_ROOT_KEY } from '../../types'
import type { AssetDisposalKind, AssetRow } from '../../types'

// ── انواع پاسخ جزئیات ────────────────────────────────────────────────────────

/** یک ردیف استهلاک پوشاننده — run دارای jalaliYear/jalaliMonth است.
 *  GET /api/assets/[id] این فیلد را با select run:{jalaliYear,jalaliMonth} برمی‌گرداند (کارت ۱۱b). */
export interface AssetDetailEntry {
  id: string
  runId: string
  amount: number
  openingBookValue: number
  closingBookValue: number
  run: {
    jalaliYear: number
    jalaliMonth: number
  }
}

export interface AssetDetailDisposal {
  id: string
  kind: 'SALE' | 'SCRAP' | 'LOSS'
  disposedAt: string
  proceeds: number
  bookValueAtDisposal: number
  result: number
  note: string | null
}

/** شکل کامل‌تر AssetRow برای صفحهٔ جزئیات — شامل depreciationEntries و disposal کامل. */
export interface AssetDetailData extends Omit<AssetRow, 'disposal' | '_count'> {
  depreciationEntries: AssetDetailEntry[]
  totalDepreciation: number
  bookValue: number
  disposal: AssetDetailDisposal | null
  paymentsOut: Array<{
    id: string
    paidAt: string
    amount: number
    note: string | null
    paidByStakeholder?: { id: string; name: string } | null
  }>
  createdBy: { name: string } | null
}

export interface AssetDetailResponse {
  success: true
  data: AssetDetailData
}

// ── کلید کوئری ────────────────────────────────────────────────────────────────

const DETAIL_KEY = 'bazaar-asset-detail'

function useInvalidateAssetDetail(id: string) {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: [DETAIL_KEY, id] })
    // فهرست دارایی‌ها هم باید تازه شود — وضعیت DISPOSED عوض شده
    qc.invalidateQueries({ queryKey: [ASSETS_ROOT_KEY] })
  }
}

// ── خود دارایی ────────────────────────────────────────────────────────────────

export function useAssetDetail(id: string) {
  return useQuery({
    queryKey: [DETAIL_KEY, id],
    queryFn: () => apiFetch<AssetDetailResponse>(`/api/assets/${id}`),
  })
}

// ── واگذاری (کارت ۰۷ — POST /api/assets/[id]/dispose) ───────────────────────

/** نوع واگذاری — alias از AssetDisposalKind مشترک برای سازگاری با importهای موجود */
export type DisposeKind = AssetDisposalKind

export interface DisposeAssetPayload {
  kind: DisposeKind
  disposedAt: string
  proceeds: number
  note?: string | null
}

export function useDisposeAsset(id: string) {
  const invalidate = useInvalidateAssetDetail(id)
  return useMutation({
    mutationFn: (payload: DisposeAssetPayload) =>
      apiFetch<{ success: true; data: unknown }>(`/api/assets/${id}/dispose`, jsonBody('POST', payload)),
    onSuccess: () => {
      invalidate()
      toast.success('واگذاری دارایی با موفقیت ثبت شد')
    },
    onError: (err: Error) => {
      // 🔴 کارت: پیام سرور عیناً نشان داده می‌شود — 409 دوره بسته و «ابتدا استهلاک اجرا کنید»
      // apiFetch قبلاً error.message را از body.error استخراج کرده؛ اینجا همان پیام است.
      toast.error(err.message)
    },
  })
}

// ── تاریخ آمادهٔ بهره‌برداری (کارت ۳۸ — ق۱۳) ───────────────────────────────

export interface SetAssetInServicePayload {
  jalaliYear: number
  jalaliMonth: number
}

/** PUT /api/assets/[id]/in-service — ثبت یا به‌روزرسانی تاریخ آمادهٔ بهره‌برداری */
export function useSetAssetInService(id: string) {
  const invalidate = useInvalidateAssetDetail(id)
  return useMutation({
    mutationFn: (payload: SetAssetInServicePayload) =>
      apiFetch<{ success: true; data: unknown }>(
        `/api/assets/${id}/in-service`,
        jsonBody('PUT', payload),
      ),
    onSuccess: () => {
      invalidate()
      toast.success('تاریخ آمادهٔ بهره‌برداری با موفقیت ثبت شد')
    },
    onError: (err: Error) => {
      // پیام سرور عیناً — 409 = قفل (استهلاک ثبت‌شده)، 422 = قبل از تاریخ اکتساب
      toast.error(err.message)
    },
  })
}

/** DELETE /api/assets/[id]/in-service — برگرداندن دارایی به «نه مشمول استهلاک» */
export function useClearAssetInService(id: string) {
  const invalidate = useInvalidateAssetDetail(id)
  return useMutation({
    mutationFn: () =>
      apiFetch<{ success: true; data: unknown }>(
        `/api/assets/${id}/in-service`,
        { method: 'DELETE' },
      ),
    onSuccess: () => {
      invalidate()
      toast.success('دارایی به «نه مشمول استهلاک» برگشت')
    },
    onError: (err: Error) => {
      toast.error(err.message)
    },
  })
}
