// Source: apps/bazaar/app/(protected)/purchases/hooks/use-purchases.ts (همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type {
  ExpenseCategoryRow,
  ExpenseDocRow,
  ExpenseKind,
  ExpenseListResponse,
  ExpensePayload,
} from '../types'
import type { PurchaseListResponse } from '../../purchases/types'

const ROOT_KEY = 'bazaar-expenses'
const CATEGORY_KEY = 'bazaar-expense-categories'

function useInvalidateExpenses() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: [ROOT_KEY] })
    // سرشکن هزینه `landedUnitCost` اقلام فاکتور خرید را عوض می‌کند — بدون این، صفحهٔ
    // فاکتور تا رفرش دستی عدد قدیمی نشان می‌دهد
    qc.invalidateQueries({ queryKey: ['bazaar-purchase-invoices'] })
  }
}

export interface ExpenseListParams {
  page: number
  limit: number
  q: string
  kind: ExpenseKind | null
}

export function useExpenseList(params: ExpenseListParams) {
  const search = new URLSearchParams({ page: String(params.page), limit: String(params.limit) })
  if (params.q.trim()) search.set('q', params.q.trim())
  if (params.kind) search.set('kind', params.kind)

  return useQuery({
    queryKey: [ROOT_KEY, 'list', params],
    queryFn: () => apiFetch<ExpenseListResponse>(`/api/expenses?${search.toString()}`),
    placeholderData: (prev) => prev,
  })
}

export function useExpenseCategories(includeInactive = false) {
  return useQuery({
    queryKey: [CATEGORY_KEY, includeInactive],
    queryFn: () =>
      apiFetch<{ success: true; data: { items: ExpenseCategoryRow[] } }>(
        `/api/expense-categories${includeInactive ? '?all=1' : ''}`,
      ),
  })
}

export function useCreateExpenseCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string; kind: ExpenseKind }) =>
      apiFetch<{ success: true; data: ExpenseCategoryRow }>('/api/expense-categories', jsonBody('POST', data)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [CATEGORY_KEY] })
      toast.success('دستهٔ هزینه ساخته شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateExpenseCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...data }: { id: string; name?: string; kind?: ExpenseKind; isActive?: boolean }) =>
      apiFetch<{ success: true; data: ExpenseCategoryRow }>(
        `/api/expense-categories/${id}`,
        jsonBody('PATCH', data),
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: [CATEGORY_KEY] }),
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useCreateExpense() {
  const invalidate = useInvalidateExpenses()
  return useMutation({
    mutationFn: (data: ExpensePayload) =>
      apiFetch<{ success: true; data: ExpenseDocRow }>('/api/expenses', jsonBody('POST', data)),
    onSuccess: (res) => {
      invalidate()
      const allocations = res.data.allocations?.length ?? 0
      toast.success(
        allocations > 0
          ? `هزینه ثبت و روی ${allocations.toLocaleString('fa-IR')} قلم سرشکن شد`
          : 'هزینه ثبت شد',
      )
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useDeleteExpense() {
  const invalidate = useInvalidateExpenses()
  return useMutation({
    mutationFn: (id: string) => apiFetch<{ success: true }>(`/api/expenses/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      invalidate()
      toast.success('هزینه حذف شد — بهای تمام‌شدهٔ اقلام بازمحاسبه شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useExpenseDoc(id: string | null) {
  return useQuery({
    queryKey: [ROOT_KEY, 'one', id],
    queryFn: () => apiFetch<{ success: true; data: ExpenseDocRow }>(`/api/expenses/${id}`),
    enabled: Boolean(id),
  })
}

/** فاکتورهای خرید **تأییدشده** — تنها هدف مجاز سرشکن (سرور هم همین را الزام می‌کند) */
export function useConfirmedPurchases() {
  return useQuery({
    queryKey: ['bazaar-purchase-invoices', 'confirmed-for-allocation'],
    queryFn: () =>
      apiFetch<PurchaseListResponse>('/api/purchase-invoices?status=CONFIRMED&limit=100'),
  })
}
