import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreatePromotionValues, UpdatePromotionValues } from '@/lib/validations/promotion'

export interface PromotionFilters {
  page?: number
  limit?: number
  search?: string
  type?: string
  status?: string
  channel?: string
  sortBy?: string
  sortOrder?: string
}

export function usePromotionList(filters: PromotionFilters = {}) {
  const { page = 1, limit = 10, search = '', type = '', status = '', channel = '', sortBy = 'createdAt', sortOrder = 'desc' } = filters
  return useQuery({
    queryKey: ['promotions', { page, limit, search, type, status, channel, sortBy, sortOrder }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), sortBy, sortOrder })
      if (search) params.set('search', search)
      if (type) params.set('type', type)
      if (status) params.set('status', status)
      if (channel) params.set('channel', channel)
      const res = await fetch(`/api/promotions?${params}`)
      if (!res.ok) throw new Error('خطا در دریافت تبلیغات')
      return res.json()
    },
  })
}

export function usePromotion(id: string) {
  return useQuery({
    queryKey: ['promotions', id],
    queryFn: async () => {
      const res = await fetch(`/api/promotions/${id}`)
      if (!res.ok) throw new Error('خطا در دریافت تبلیغ')
      return res.json()
    },
    enabled: !!id,
  })
}

export function usePromotionStats() {
  return useQuery({
    queryKey: ['promotions', 'stats'],
    queryFn: async () => {
      const res = await fetch('/api/promotions/stats')
      if (!res.ok) throw new Error('خطا در دریافت آمار')
      return res.json()
    },
  })
}

export function useCreatePromotion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreatePromotionValues) => {
      const res = await fetch('/api/promotions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت') }
      return res.json()
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['promotions'] }); toast.success('تبلیغ با موفقیت ثبت شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdatePromotion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdatePromotionValues }) => {
      const res = await fetch(`/api/promotions/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در بروزرسانی') }
      return res.json()
    },
    onSuccess: (_, vars) => { qc.invalidateQueries({ queryKey: ['promotions'] }); qc.invalidateQueries({ queryKey: ['promotions', vars.id] }); toast.success('تبلیغ بروزرسانی شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeletePromotion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/promotions/${id}`, { method: 'DELETE' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در حذف') }
      return res.json()
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['promotions'] }); toast.success('تبلیغ حذف شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useChangePromotionStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: string; reason?: string }) => {
      const res = await fetch(`/api/promotions/${id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, reason }) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در تغییر وضعیت') }
      return res.json()
    },
    onSuccess: (_, vars) => { qc.invalidateQueries({ queryKey: ['promotions'] }); qc.invalidateQueries({ queryKey: ['promotions', vars.id] }); toast.success('وضعیت تبلیغ تغییر کرد') },
    onError: (e: Error) => toast.error(e.message),
  })
}
