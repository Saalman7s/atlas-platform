// Source: apps/bazaar/app/pos/hooks/use-pos.ts (الگوی apiFetch محلی + useMutation)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { AssignedBarcode, QueueProduct, SelectedProduct } from '../types'
import { apiFetch } from '@/lib/api-fetch'

export interface LabelProduct {
  id: string
  name: string
  sku: string
  price: number | null
  barcodes: AssignedBarcode[]
}

const QUEUE_KEY = ['bazaar-barcode-assign-queue']

export function useQueue(search: string) {
  return useQuery({
    queryKey: [...QUEUE_KEY, search],
    queryFn: () =>
      apiFetch<{ success: true; data: QueueProduct[] }>(
        `/api/barcode-assign/queue?search=${encodeURIComponent(search)}`,
      ),
  })
}

export interface AssignPayload {
  productId: string
  barcode: string
  kind: 'UNIT' | 'PACK'
  packQty?: number
  label?: string
}

export function useAssignBarcode() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: AssignPayload) =>
      apiFetch<{ success: true; data: SelectedProduct }>('/api/barcode-assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUEUE_KEY })
    },
  })
}

export function useGenerateLocalBarcode() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: { productId: string; label?: string }) =>
      apiFetch<{ success: true; data: SelectedProduct }>('/api/barcode-assign/local', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUEUE_KEY })
      toast.success('بارکد محلی ساخته شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useLabels(ids: string[]) {
  return useQuery({
    queryKey: ['bazaar-barcode-labels', ids],
    queryFn: () =>
      apiFetch<{ success: true; data: LabelProduct[] }>(
        `/api/products/labels?ids=${encodeURIComponent(ids.join(','))}`,
      ),
    enabled: ids.length > 0,
  })
}

export function useSetNoBarcode() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ productId, noBarcode }: { productId: string; noBarcode: boolean }) =>
      apiFetch<{ success: true; data: unknown }>(`/api/products/${productId}/no-barcode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ noBarcode }),
      }),
    onSuccess: (_res, variables) => {
      qc.invalidateQueries({ queryKey: QUEUE_KEY })
      toast.success(variables.noBarcode ? 'کالا بدون بارکد علامت‌گذاری شد' : 'کالا به صف بارکدزنی برگشت')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
