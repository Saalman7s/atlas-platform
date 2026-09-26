// Source: apps/bazaar/app/(protected)/categories/hooks/use-categories.ts (الگوی useQuery/useMutation + apiFetch)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type { ChartVariantKey } from '@/lib/accounting/types'
import type { AccountApiPayload } from '../lib/validation'
import type {
  AccountRow,
  AccountTableResponse,
  AccountTreeResponse,
  DefaultChartResponse,
} from '../types'

const TREE_KEY = 'bazaar-accounts-tree'
const TABLE_KEY = 'bazaar-accounts-table'

/** نمای درختی: کل درخت سازمان، بدون صفحه‌بندی (بند «مهم» ۵ کارت — دلیل در app/api/accounts/route.ts) */
export function useAccountTree() {
  return useQuery({
    queryKey: [TREE_KEY],
    queryFn: () => apiFetch<AccountTreeResponse>('/api/accounts?view=tree'),
    placeholderData: (prev) => prev,
  })
}

export interface AccountTableFilters {
  page: number
  limit: number
  q: string
}

/** نمای جدولی: صفحه‌بندی/جست‌وجوی سمت سرور — همان الگوی useInvoiceList */
export function useAccountTable(filters: AccountTableFilters) {
  const params = new URLSearchParams({
    view: 'table',
    page: String(filters.page),
    limit: String(filters.limit),
  })
  if (filters.q.trim()) params.set('q', filters.q.trim())

  return useQuery({
    queryKey: [TABLE_KEY, filters],
    queryFn: () => apiFetch<AccountTableResponse>(`/api/accounts?${params.toString()}`),
    placeholderData: (prev) => prev,
  })
}

function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: [TREE_KEY] })
  qc.invalidateQueries({ queryKey: [TABLE_KEY] })
}

export function useCreateAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: AccountApiPayload) =>
      apiFetch<{ success: true; data: AccountRow }>('/api/accounts', jsonBody('POST', data)),
    onSuccess: () => {
      invalidateAll(qc)
      toast.success('حساب با موفقیت ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateAccount(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: AccountApiPayload) =>
      apiFetch<{ success: true; data: AccountRow }>(`/api/accounts/${id}`, jsonBody('PATCH', data)),
    onSuccess: () => {
      invalidateAll(qc)
      toast.success('حساب ویرایش شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteAccount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ success: true; data: { deactivated: boolean }; message?: string }>(`/api/accounts/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: (res) => {
      invalidateAll(qc)
      toast.success(res.message ?? (res.data.deactivated ? 'حساب غیرفعال شد' : 'حساب حذف شد'))
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useGenerateDefaultChart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (variant: ChartVariantKey) =>
      apiFetch<DefaultChartResponse>('/api/accounts/default-chart', jsonBody('POST', { variant })),
    onSuccess: (res) => {
      invalidateAll(qc)
      toast.success(`کدینگ پیش‌فرض ساخته شد — ${res.data.accountsCreated.toLocaleString('fa-IR')} سرفصل`)
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
