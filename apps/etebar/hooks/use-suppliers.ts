import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface SupplierFilters {
  page?: number
  limit?: number
  search?: string
  isActive?: boolean | ''
  category?: string
}

export function useSupplierList(filters: SupplierFilters = {}) {
  const { page = 1, limit = 20, search = '', isActive = '', category = '' } = filters
  return useQuery({
    queryKey: ['suppliers', { page, limit, search, isActive, category }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (search) params.set('search', search)
      if (isActive !== '') params.set('isActive', String(isActive))
      if (category) params.set('category', category)
      const res = await fetch(`/api/suppliers?${params}`)
      if (!res.ok) throw new Error('خطا در دریافت فروشگاه‌ها')
      return res.json()
    },
  })
}

export function useSupplier(id: string) {
  return useQuery({
    queryKey: ['suppliers', id],
    queryFn: async () => {
      const res = await fetch(`/api/suppliers/${id}`)
      if (!res.ok) throw new Error('خطا در دریافت فروشگاه')
      return res.json()
    },
    enabled: !!id,
  })
}

export function useCreateSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'خطا در ثبت') }
      return res.json()
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['suppliers'] }); toast.success('فروشگاه با موفقیت ثبت شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) => {
      const res = await fetch(`/api/suppliers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'خطا در بروزرسانی') }
      return res.json()
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      queryClient.invalidateQueries({ queryKey: ['suppliers', vars.id] })
      toast.success('فروشگاه بروزرسانی شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/suppliers/${id}`, { method: 'DELETE' })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'خطا در حذف') }
      return res.json()
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['suppliers'] }); toast.success('فروشگاه حذف شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useToggleSupplierStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/suppliers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      })
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'خطا') }
      return res.json()
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      toast.success(vars.isActive ? 'فروشگاه فعال شد' : 'فروشگاه غیرفعال شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
