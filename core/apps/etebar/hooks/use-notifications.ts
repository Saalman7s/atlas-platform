'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface NotificationFilters {
  page?: number
  limit?: number
  type?: string
  priority?: string
  status?: string
  range?: string
}

export function useNotificationList(filters: NotificationFilters = {}) {
  const { page = 1, limit = 10, type = '', priority = '', status = 'all', range = 'all' } = filters
  return useQuery({
    queryKey: ['notifications', { page, limit, type, priority, status, range }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        status,
        range,
      })
      if (type) params.set('type', type)
      if (priority) params.set('priority', priority)
      const res = await fetch(`/api/notifications?${params}`)
      if (!res.ok) throw new Error('خطا در دریافت اعلان‌ها')
      return res.json()
    },
  })
}

export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async () => {
      const res = await fetch('/api/notifications/unread-count')
      if (!res.ok) throw new Error('خطا در دریافت تعداد اعلان‌های خوانده‌نشده')
      return res.json()
    },
    refetchInterval: 60_000,
  })
}

export function useMarkNotificationRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/notifications/${id}`, { method: 'PATCH' })
      if (!res.ok) throw new Error('خطا در خواندن اعلان')
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
    },
  })
}

export function useDeleteNotification() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/notifications/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('خطا در حذف اعلان')
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      toast.success('اعلان حذف شد')
    },
    onError: (error: Error) => toast.error(error.message),
  })
}

export function useReadAllNotifications() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications/read-all', { method: 'PATCH' })
      if (!res.ok) throw new Error('خطا در خواندن همه اعلان‌ها')
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] })
      toast.success('همه اعلان‌ها خوانده شد')
    },
  })
}

export function useGenerateNotifications() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications/generate', { method: 'POST' })
      if (!res.ok) throw new Error('خطا در تولید اعلان‌ها')
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  })
}
