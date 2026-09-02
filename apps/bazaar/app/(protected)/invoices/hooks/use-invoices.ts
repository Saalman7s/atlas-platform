'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch } from '@/lib/api-fetch'
import { ACTIVE_SHIFT_KEY } from '../../shifts/hooks/use-shifts'
import type { InvoiceListResponse, InvoiceStatus } from '../types'
// شکل کامل فاکتور یک بار در ماژول فروش تعریف شده؛ دیالوگ پرداخت هم همان را می‌گیرد
import type { InvoiceRow } from '../../pos/types'

export const INVOICES_KEY = 'bazaar-invoices'

export interface InvoiceListFilters {
  page: number
  limit: number
  status: InvoiceStatus | null
  q: string
  from: string | null
  to: string | null
}

export function useInvoiceList(filters: InvoiceListFilters) {
  const params = new URLSearchParams({
    page: String(filters.page),
    limit: String(filters.limit),
  })
  if (filters.status) params.set('status', filters.status)
  if (filters.q.trim()) params.set('q', filters.q.trim())
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)

  return useQuery({
    queryKey: [INVOICES_KEY, filters],
    queryFn: () => apiFetch<InvoiceListResponse>(`/api/invoices?${params.toString()}`),
    placeholderData: (prev) => prev,
  })
}

/**
 * تبدیل پیش‌فاکتور به فاکتور — همان PATCH که صفحهٔ فروش هم استفاده می‌کند.
 * این تنها انتقال وضعیتی است که API اجازه می‌دهد.
 */
export function useConfirmInvoice() {
  const qc = useQueryClient()
  return useMutation({
    // پاسخ کاملِ فاکتور برمی‌گردد، نه فقط شماره — دکمهٔ «پرداخت» فهرست، بلافاصله بعد از
    // تأیید همین شیء را به دیالوگ پرداخت می‌دهد
    mutationFn: (id: string) =>
      apiFetch<{ success: true; data: InvoiceRow }>(`/api/invoices/${id}`, {
        method: 'PATCH',
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [INVOICES_KEY] })
      qc.invalidateQueries({ queryKey: ACTIVE_SHIFT_KEY })
      toast.success(`پیش‌فاکتور ${res.data.number} به فاکتور تبدیل شد`)
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
