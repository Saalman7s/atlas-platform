// Source: apps/bazaar/app/(protected)/assets/hooks/use-assets.ts (همان الگوی
// useQuery/useMutation + invalidate + toast)
// فاز ۱۹ کارت ۱۵ — هوک‌های کلاینت دفتر مغایرت انبار.
//
// 🔴 تنها جایی که از `apiFetch` (lib/api-fetch.ts) فاصله می‌گیریم: ثبت نتیجه.
// `apiFetch` روی پاسخ ناموفق فقط `json.error` را به یک `Error` تبدیل می‌کند و بقیهٔ
// بدنه را دور می‌ریزد — ولی مسیر resolve (کارت ۱۳ / OQ-4 = ج) تمام اطلاعِ تصمیمِ
// «دورهٔ جاری یا بازگشایی» را در کلید `periodChoice` همان بدنه می‌فرستد، با چهار
// `action` متفاوت که دو تایشان کد HTTP یکسان (۴۰۹) دارند. با apiFetch این صفحه
// نمی‌توانست بین «دیالوگ دو گزینه‌ای» و «پیام + لینک به /periods» فرق بگذارد.
// پس فقط برای این یک مسیر، یک fetch محلی که بدنهٔ کامل را در خطا حمل می‌کند.
// خواندن‌ها همان apiFetch مشترک را دارند.
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'
import {
  DISCREPANCIES_ROOT_KEY,
  type DiscrepancyDetailResponse,
  type DiscrepancyListResponse,
  type DiscrepancyResolutionKind,
  type DiscrepancySource,
  type DiscrepancyStatus,
  type ResolutionPeriodSignal,
  type ResolveRequest,
  type ResolveResult,
} from '../types'

export interface DiscrepancyListParams {
  page?: number
  limit?: number
  search?: string
  status?: DiscrepancyStatus | null
  source?: DiscrepancySource | null
  resolutionKind?: DiscrepancyResolutionKind | null
  productId?: string | null
}

function useInvalidateDiscrepancies() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [DISCREPANCIES_ROOT_KEY] })
}

export function useDiscrepancies(params: DiscrepancyListParams = {}) {
  const { page = 1, limit = 20, search = '', status, source, resolutionKind, productId } = params
  const sp = new URLSearchParams()
  sp.set('page', String(page))
  sp.set('limit', String(limit))
  if (search) sp.set('search', search)
  if (status) sp.set('status', status)
  if (source) sp.set('source', source)
  if (resolutionKind) sp.set('resolutionKind', resolutionKind)
  if (productId) sp.set('productId', productId)

  return useQuery({
    queryKey: [
      DISCREPANCIES_ROOT_KEY,
      'list',
      page,
      limit,
      search,
      status ?? '',
      source ?? '',
      resolutionKind ?? '',
      productId ?? '',
    ],
    queryFn: () => apiFetch<DiscrepancyListResponse>(`/api/inventory/discrepancies?${sp.toString()}`),
    placeholderData: (prev) => prev,
  })
}

/** جزئیات یک ردیف — فقط وقتی Sheet باز است (`enabled`), چون پاسخش از فهرست سنگین‌تر
 *  است (یادداشت، نام بررسی‌کننده و سه لینک نتیجه). */
export function useDiscrepancyDetail(id: string | null) {
  return useQuery({
    queryKey: [DISCREPANCIES_ROOT_KEY, 'detail', id ?? ''],
    queryFn: () => apiFetch<DiscrepancyDetailResponse>(`/api/inventory/discrepancies/${id}`),
    enabled: Boolean(id),
  })
}

/**
 * خطای ثبت نتیجه، با بدنهٔ کامل پاسخ. `periodChoice` فقط روی چهار پاسخ کارت ۱۳ پر
 * است؛ بقیهٔ خطاها (۴۰۴/۴۰۹/۴۲۲/۵۰۱ کارت ۰۷ و ۱۱w و ۱۲) فقط `message` دارند و
 * همان‌طور که سرور نوشته نمایش داده می‌شوند — این صفحه هیچ پیام فارسی‌ای را دوباره
 * اختراع نمی‌کند.
 */
export class ResolveDiscrepancyError extends Error {
  readonly status: number
  readonly periodChoice: ResolutionPeriodSignal | null

  constructor(message: string, status: number, periodChoice: ResolutionPeriodSignal | null) {
    super(message)
    this.name = 'ResolveDiscrepancyError'
    this.status = status
    this.periodChoice = periodChoice
  }
}

export function useResolveDiscrepancy() {
  const invalidate = useInvalidateDiscrepancies()
  return useMutation<ResolveResult, ResolveDiscrepancyError, ResolveRequest>({
    mutationFn: async ({ id, note, periodChoice, body }) => {
      const res = await fetch(`/api/inventory/discrepancies/${id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...body,
          note,
          // 🔴 کلید را فقط وقتی می‌فرستیم که کاربر صریحاً انتخاب کرده باشد (کارت ۱۵
          // must: «Never preselect either option»). zod این فیلد را nullish گرفته،
          // پس نبودنش در حالت عادی خطا نیست.
          ...(periodChoice ? { periodChoice } : {}),
        }),
      })
      const text = await res.text()
      let json: unknown
      try {
        json = text ? JSON.parse(text) : {}
      } catch {
        throw new ResolveDiscrepancyError(`پاسخ نامعتبر از سرور (${res.status})`, res.status, null)
      }
      if (!res.ok) {
        const payload = json as { error?: string; periodChoice?: ResolutionPeriodSignal } | null
        throw new ResolveDiscrepancyError(
          payload?.error ?? `خطای سرور (${res.status})`,
          res.status,
          payload?.periodChoice ?? null,
        )
      }
      return (json as { success: true; data: ResolveResult }).data
    },
    onSuccess: () => {
      invalidate()
      toast.success('نتیجهٔ بررسی ثبت شد')
    },
    // 🔴 پاسخ‌های «دوره» خطای کاربر نیستند، یک سؤال‌اند — toast نمی‌گیرند، خودِ Sheet
    // دیالوگ/پیام مربوطه را نشان می‌دهد. بقیهٔ خطاها toast می‌گیرند، مثل هر مسیر دیگر.
    onError: (err) => {
      if (!err.periodChoice) toast.error(err.message)
    },
  })
}
