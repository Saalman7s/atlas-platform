import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateExpenseValues, UpdateExpenseValues } from '@/lib/validations/expense'

export interface ExpenseFilters {
  page?: number
  limit?: number
  search?: string
  category?: string
  status?: string
  promotionId?: string
  supplierId?: string
  sortBy?: string
  sortOrder?: string
}

export function useExpenseList(filters: ExpenseFilters = {}) {
  const { page = 1, limit = 10, search = '', category = '', status = '', promotionId = '', supplierId = '', sortBy = 'createdAt', sortOrder = 'desc' } = filters
  return useQuery({
    queryKey: ['expenses', { page, limit, search, category, status, promotionId, supplierId, sortBy, sortOrder }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), sortBy, sortOrder })
      if (search) params.set('search', search)
      if (category) params.set('category', category)
      if (status) params.set('status', status)
      if (promotionId) params.set('promotionId', promotionId)
      if (supplierId) params.set('supplierId', supplierId)
      const res = await fetch(`/api/expenses?${params}`)
      if (!res.ok) throw new Error('خطا در دریافت هزینه‌ها')
      return res.json()
    },
  })
}

export function useExpense(id: string) {
  return useQuery({
    queryKey: ['expenses', id],
    queryFn: async () => {
      const res = await fetch(`/api/expenses/${id}`)
      if (!res.ok) throw new Error('خطا در دریافت هزینه')
      return res.json()
    },
    enabled: !!id,
  })
}

export function useExpenseStats() {
  return useQuery({
    queryKey: ['expenses', 'stats'],
    queryFn: async () => {
      const res = await fetch('/api/expenses/stats')
      if (!res.ok) throw new Error('خطا در دریافت آمار')
      return res.json()
    },
  })
}

export function useCreateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateExpenseValues) => {
      const res = await fetch('/api/expenses', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت') }
      return res.json()
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expenses'] }); qc.invalidateQueries({ queryKey: ['promotions'] }); toast.success('هزینه با موفقیت ثبت شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateExpenseValues }) => {
      const res = await fetch(`/api/expenses/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در بروزرسانی') }
      return res.json()
    },
    onSuccess: (_, vars) => { qc.invalidateQueries({ queryKey: ['expenses'] }); qc.invalidateQueries({ queryKey: ['expenses', vars.id] }); qc.invalidateQueries({ queryKey: ['promotions'] }); toast.success('هزینه بروزرسانی شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در حذف') }
      return res.json()
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expenses'] }); qc.invalidateQueries({ queryKey: ['promotions'] }); toast.success('هزینه حذف شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useBulkChangeExpenseStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: { ids: string[]; status: string }) => {
      const res = await fetch('/api/expenses/bulk-status', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در تغییر وضعیت گروهی') }
      return res.json()
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['expenses'] })
      qc.invalidateQueries({ queryKey: ['promotions'] })
      const { updated, skipped } = res.data as { updated: number; skipped: number }
      if (skipped > 0) {
        toast.success(`${updated} مورد بروزرسانی شد، ${skipped} مورد به دلیل عدم امکان تغییر وضعیت رد شد`)
      } else {
        toast.success(`${updated} مورد بروزرسانی شد`)
      }
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useChangeExpenseStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: string; reason?: string }) => {
      const res = await fetch(`/api/expenses/${id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, reason }) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در تغییر وضعیت') }
      return res.json()
    },
    onSuccess: (_, vars) => { qc.invalidateQueries({ queryKey: ['expenses'] }); qc.invalidateQueries({ queryKey: ['expenses', vars.id] }); qc.invalidateQueries({ queryKey: ['promotions'] }); toast.success('وضعیت هزینه تغییر کرد') },
    onError: (e: Error) => toast.error(e.message),
  })
}
