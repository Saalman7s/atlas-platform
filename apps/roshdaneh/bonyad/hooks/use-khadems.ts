// Source: apps/mizban/hooks/use-events.ts (الگوی react-query query/mutation)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateKhademValues, UpdateKhademValues } from '@/bonyad/lib/hosting/validations/khadem'

export function useKhademsList(params: {
  search?: string
  khademDepartmentId?: string
  presenceStatus?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  page: number
  pageSize: number
}) {
  const query = new URLSearchParams()
  if (params.search) query.set('search', params.search)
  if (params.khademDepartmentId) query.set('khademDepartmentId', params.khademDepartmentId)
  if (params.presenceStatus) query.set('presenceStatus', params.presenceStatus)
  if (params.sortBy) query.set('sortBy', params.sortBy)
  if (params.sortOrder) query.set('sortOrder', params.sortOrder)
  query.set('page', String(params.page))
  query.set('pageSize', String(params.pageSize))

  return useQuery({
    queryKey: ['khadems', params],
    queryFn: async () => {
      const res = await fetch(`/api/hosting/khadems?${query.toString()}`)
      if (!res.ok) throw new Error('خطا در دریافت خادمان')
      return res.json()
    },
  })
}

export function useKhademStats() {
  return useQuery({
    queryKey: ['khadems', 'stats'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/khadems/stats')
      if (!res.ok) throw new Error('خطا در دریافت آمار خادمان')
      return res.json()
    },
  })
}

export function useKhademAttendance(khademId: string | null) {
  return useQuery({
    queryKey: ['khadems', khademId, 'attendance'],
    enabled: !!khademId,
    queryFn: async () => {
      const res = await fetch(`/api/hosting/khadems/${khademId}/attendance`)
      if (!res.ok) throw new Error('خطا در دریافت تاریخچه‌ی تردد')
      return res.json()
    },
  })
}

export function useCreateKhadem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateKhademValues) => {
      const res = await fetch('/api/hosting/khadems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت خادم') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['khadems'] })
      toast.success('خادم ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateKhadem(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateKhademValues) => {
      const res = await fetch(`/api/hosting/khadems/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ویرایش خادم') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['khadems'] })
      toast.success('خادم ویرایش شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useIssueKhademCard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/hosting/khadems/${id}/card`, { method: 'POST' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در صدور کارت') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['khadems'] })
      toast.success('کارت صادر شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useExitKhadem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/hosting/khadems/${id}/exit`, { method: 'POST' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت خروج') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['khadems'] })
      toast.success('خروج ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
