// Source: apps/etebar/hooks/use-contracts.ts (الگوی react-query mutations/queries)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateEventValues, UpdateEventValues } from '@/bonyad/lib/hosting/validations/event'

export function useEventList() {
  return useQuery({
    queryKey: ['events'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/events')
      if (!res.ok) throw new Error('خطا در دریافت دوره‌ها')
      return res.json()
    },
  })
}

export function useActiveEvent() {
  return useQuery({
    queryKey: ['events', 'active'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/events/active')
      if (!res.ok) throw new Error('خطا در دریافت دوره‌ی فعال')
      return res.json()
    },
  })
}

export function useCreateEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateEventValues) => {
      const res = await fetch('/api/hosting/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت دوره') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] })
      toast.success('دوره با موفقیت ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateEvent(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateEventValues) => {
      const res = await fetch(`/api/hosting/events/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ویرایش دوره') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] })
      toast.success('دوره با موفقیت ویرایش شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useActivateEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/hosting/events/${id}/activate`, { method: 'POST' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در فعال‌سازی دوره') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] })
      toast.success('دوره فعال شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useCloseEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/hosting/events/${id}/close`, { method: 'POST' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در اتمام دوره') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['events'] })
      toast.success('دوره با موفقیت اتمام یافت')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
