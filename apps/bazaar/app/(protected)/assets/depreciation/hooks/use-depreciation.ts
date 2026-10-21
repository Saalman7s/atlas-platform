// Source: apps/bazaar/app/(protected)/stakeholders/hooks/use-stakeholders.ts (الگوی هوک)
// فاز ۲۱ کارت ۱۲ — هوک‌های اجرای استهلاک ماهانه.
// GET: پیش‌نمایش خطوط استهلاک یک ماه جلالی (بدون نوشتن).
// POST: ثبت اجرا داخل $transaction — @@unique ایدمپوتنسی را تضمین می‌کند (ق۴ پک).
'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import { ASSETS_ROOT_KEY } from '../../types'

// ── نوع پاسخ پیش‌نمایش GET ─────────────────────────────────────────────────

export interface DepreciationPreviewLine {
  assetId: string
  assetName: string
  amount: number
  openingBookValue: number
  closingBookValue: number
}

export interface DepreciationPreviewData {
  jalaliYear: number
  jalaliMonth: number
  count: number
  totalAmount: number
  lines: DepreciationPreviewLine[]
  /** دارایی‌های فعالی که تاریخ آمادهٔ بهره‌برداری ندارند — از GET /api/assets/depreciation کارت ۳۵ */
  notInServiceCount: number
  notInService: { id: string; name: string }[]
}

export interface DepreciationPreviewResponse {
  success: true
  data: DepreciationPreviewData
}

export interface DepreciationCommitResult {
  totalAmount: number
  entryCount: number
}

export interface DepreciationCommitResponse {
  success: true
  data: DepreciationCommitResult
}

// ── پیش‌نمایش: GET /api/assets/depreciation?jalaliYear=X&jalaliMonth=Y ──────

export function useDepreciationPreview(jalaliYear: number, jalaliMonth: number) {
  return useQuery({
    queryKey: [ASSETS_ROOT_KEY, 'depreciation-preview', jalaliYear, jalaliMonth],
    queryFn: () =>
      apiFetch<DepreciationPreviewResponse>(
        `/api/assets/depreciation?jalaliYear=${jalaliYear}&jalaliMonth=${jalaliMonth}`,
      ),
    // هر بار که ماه/سال عوض می‌شود دوباره fetch می‌شود — placeholderData عمداً نداریم
    // چون داده‌های ماه قبل گمراه‌کننده‌اند.
  })
}

// ── ثبت: POST /api/assets/depreciation ──────────────────────────────────────
//
// 🔴 apiFetch روی status غیر ۲۰۰ پرتاب می‌کند؛ برای ۴۰۹ باید از raw fetch استفاده کنیم
// تا بین «دورهٔ بسته» و «اجرای تکراری» تمایز بگذاریم — هر دو ۴۰۹ هستند ولی پیام‌هاشان
// جدا است و UI آنها را جداگانه نمایش می‌دهد (کارت ۱۲).

export type CommitErrorKind = 'CLOSED_PERIOD' | 'ALREADY_RUN' | 'GENERIC'

export class DepreciationCommitError extends Error {
  constructor(
    public readonly kind: CommitErrorKind,
    message: string,
  ) {
    super(message)
    this.name = 'DepreciationCommitError'
  }
}

async function commitDepreciation(
  jalaliYear: number,
  jalaliMonth: number,
): Promise<DepreciationCommitResult> {
  const res = await fetch('/api/assets/depreciation', jsonBody('POST', { jalaliYear, jalaliMonth }))
  const text = await res.text()
  let json: Record<string, unknown> = {}
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {}
  } catch {
    throw new DepreciationCommitError('GENERIC', `پاسخ نامعتبر از سرور (${res.status})`)
  }

  if (res.status === 409) {
    const message = (json['error'] as string | undefined) ?? 'خطای ۴۰۹'
    // «دورهٔ X فصل Y بسته شده است» — closedPeriodMessage در روت کارت ۰۵
    if (message.includes('بسته شده است')) {
      throw new DepreciationCommitError('CLOSED_PERIOD', message)
    }
    // «این ماه قبلاً یک اجرای استهلاک دارد» — P2002 در روت کارت ۰۵
    throw new DepreciationCommitError('ALREADY_RUN', message)
  }

  if (!res.ok) {
    throw new DepreciationCommitError(
      'GENERIC',
      (json['error'] as string | undefined) ?? `خطای سرور (${res.status})`,
    )
  }

  const data = (json as { data?: DepreciationCommitResult })['data']
  if (!data) throw new DepreciationCommitError('GENERIC', 'داده‌ای در پاسخ نبود')
  return data
}

export function useRunDepreciation() {
  return useMutation({
    mutationFn: ({ jalaliYear, jalaliMonth }: { jalaliYear: number; jalaliMonth: number }) =>
      commitDepreciation(jalaliYear, jalaliMonth),
    // toast در کامپوننت — onSuccess/onError آن‌جا تعریف می‌شوند تا بتوان state را هم
    // به‌روز کرد (router.refresh برای recent runs server component).
  })
}
