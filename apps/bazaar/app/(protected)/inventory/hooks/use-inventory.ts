// Source: apps/bazaar/app/(protected)/returns/hooks/use-returns.ts (الگوی useQuery/useMutation + apiFetch)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options)
  const text = await res.text()
  let json: unknown
  try { json = text ? JSON.parse(text) : {} } catch { throw new Error(`پاسخ نامعتبر از سرور (${res.status})`) }
  if (!res.ok) {
    const message = (json as { error?: string } | null)?.error ?? `خطای سرور (${res.status})`
    throw new Error(message)
  }
  return json as T
}

export interface StockCountRow {
  id: string
  name: string
  sku: string
  unit: string | null
  stockQty: number | null
  trackInventory: boolean
  category: { id: string; name: string } | null
  supplier: { id: string; name: string } | null
}

export interface StockCountListParams {
  page: number
  limit: number
  search?: string
  categoryId?: string
  supplierId?: string
}

export function useStockCountList(params: StockCountListParams) {
  const qs = new URLSearchParams()
  qs.set('page', String(params.page))
  qs.set('limit', String(params.limit))
  if (params.search) qs.set('search', params.search)
  if (params.categoryId) qs.set('categoryId', params.categoryId)
  if (params.supplierId) qs.set('supplierId', params.supplierId)

  return useQuery({
    queryKey: ['bazaar-inventory-count', params],
    queryFn: () =>
      apiFetch<{
        success: true
        data: { items: StockCountRow[]; pagination: { total: number; totalPages: number } }
      }>(`/api/inventory/count?${qs}`),
    placeholderData: (prev) => prev,
  })
}

export interface AdjustmentSubmitPayload {
  note: string
  items: { productId: string; countedQty: number }[]
}

export function useSubmitAdjustment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: AdjustmentSubmitPayload) =>
      apiFetch<{ success: true; data: { applied: { productId: string; from: number; to: number; qty: number }[] } }>(
        '/api/inventory/count',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        },
      ),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['bazaar-inventory-count'] })
      qc.invalidateQueries({ queryKey: ['bazaar-inventory-moves'] })
      qc.invalidateQueries({ queryKey: ['bazaar-products'] })
      const count = res.data.applied.length
      toast.success(count > 0 ? `اصلاح ${count} کالا ثبت شد` : 'هیچ اختلافی برای ثبت نبود')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export type StockMoveType = 'PURCHASE' | 'SALE' | 'RETURN' | 'ADJUSTMENT' | 'UNPACK'

export interface StockMoveRow {
  id: string
  type: StockMoveType
  qty: number
  unitCost: number | null
  balanceAfter: number
  invoiceId: string | null
  salesReturnId: string | null
  importBatchId: string | null
  note: string | null
  createdById: string
  createdByName: string | null
  createdAt: string
}

export interface StockMovesResponse {
  success: true
  data: {
    product: { id: string; name: string; sku: string; unit: string | null; stockQty: number | null }
    moves: StockMoveRow[]
  }
}

export function useStockMoves(productId: string | null) {
  return useQuery({
    queryKey: ['bazaar-inventory-moves', productId],
    queryFn: () => apiFetch<StockMovesResponse>(`/api/inventory/moves?productId=${productId}`),
    enabled: !!productId,
  })
}
