// Source: apps/bazaar/app/pos/hooks/use-pos.ts (الگوی apiFetch محلی + useMutation)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CategoryOption, ImportBatchCurrency, ImportBatchDetail, Supplier } from '../types'

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: unknown
  try {
    json = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`پاسخ نامعتبر از سرور (${res.status})`)
  }
  if (!res.ok) {
    const message = (json as { error?: string } | null)?.error ?? `خطای سرور (${res.status})`
    throw new Error(message)
  }
  return json as T
}

export function useSuppliers() {
  return useQuery({
    queryKey: ['bazaar-suppliers'],
    queryFn: () => apiFetch<{ success: true; data: Supplier[] }>('/api/suppliers'),
  })
}

// فاز ۴ بند ۲: دسته‌بندی هم مثل تأمین‌کننده پیش از آپلود انتخاب می‌شود
export function useImportCategories() {
  return useQuery({
    queryKey: ['bazaar-categories'],
    queryFn: () => apiFetch<{ success: true; data: { items: CategoryOption[] } }>('/api/categories'),
  })
}

export function useParsePdfInvoice() {
  return useMutation({
    mutationFn: async ({
      file,
      supplierName,
      categoryId,
      currency,
    }: {
      file: File
      supplierName: string
      categoryId: string
      currency: ImportBatchCurrency
    }) => {
      const form = new FormData()
      form.append('file', file)
      form.append('supplierName', supplierName)
      form.append('categoryId', categoryId)
      form.append('currency', currency)
      return apiFetch<{ success: true; data: { batch: ImportBatchDetail } }>(
        '/api/import/pdf/parse',
        { method: 'POST', body: form },
      )
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useConfirmImportBatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ batchId, prices }: { batchId: string; prices: Record<string, number> }) =>
      apiFetch<{ success: true; data: ImportBatchDetail }>(`/api/import/pdf/${batchId}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prices }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['bazaar-suppliers'] })
      toast.success(
        `import تأیید شد: ${res.data.newCount} کالای جدید، ${res.data.duplicateCount} به‌روزرسانی شد`,
      )
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
