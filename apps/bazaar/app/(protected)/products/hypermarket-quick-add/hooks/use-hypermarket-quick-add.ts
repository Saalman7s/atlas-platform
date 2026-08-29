// Source: apps/bazaar/app/pos/hooks/use-pos.ts (الگوی apiFetch محلی + useMutation)
'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { SupplierOption } from '../../hooks/use-products'
import type { QuickAddedProduct, QuickAddLookupResult, QuickAddPayload } from '../types'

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

export function useQuickAddLookup() {
  return useMutation({
    mutationFn: (barcode: string) =>
      apiFetch<{ success: true; data: QuickAddLookupResult }>(
        `/api/products/hypermarket-quick-add/lookup?barcode=${encodeURIComponent(barcode)}`,
      ),
  })
}

// POST /api/suppliers دیگر requireAdmin ندارد (کامیت 33486dd9) — findOrCreate بر اساس نام،
// همان مسیر موجود، از این‌جا فقط استفاده می‌شود
export function useFindOrCreateSupplier() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (name: string) =>
      apiFetch<{ success: true; data: SupplierOption }>('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-suppliers'] })
    },
  })
}

export function useQuickAddProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: QuickAddPayload) =>
      apiFetch<{ success: true; data: QuickAddedProduct }>('/api/products/hypermarket-quick-add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-products'] })
      qc.invalidateQueries({ queryKey: ['bazaar-suppliers'] })
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
