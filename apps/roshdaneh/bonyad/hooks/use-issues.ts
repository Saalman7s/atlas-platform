// Source: apps/mizban/hooks/use-events.ts (الگوی react-query query/mutation)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateIssueValues, UpdateIssueValues } from '@/bonyad/lib/hosting/validations/issue'

export function useEventIssues(eventId: string) {
  return useQuery({
    queryKey: ['issues', eventId],
    queryFn: async () => {
      const res = await fetch(`/api/hosting/events/${eventId}/issues`)
      if (!res.ok) throw new Error('خطا در دریافت کسری‌ها')
      return res.json()
    },
    enabled: !!eventId,
  })
}

export function useCreateIssue(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateIssueValues) => {
      const res = await fetch(`/api/hosting/events/${eventId}/issues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['issues', eventId] })
      toast.success('ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateIssue(eventId: string, issueId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateIssueValues) => {
      const res = await fetch(`/api/hosting/events/${eventId}/issues/${issueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ویرایش') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['issues', eventId] })
      toast.success('ویرایش شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteIssue(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (issueId: string) => {
      const res = await fetch(`/api/hosting/events/${eventId}/issues/${issueId}`, { method: 'DELETE' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در حذف') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['issues', eventId] })
      toast.success('حذف شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
