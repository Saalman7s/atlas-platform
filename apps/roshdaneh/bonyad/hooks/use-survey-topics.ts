// Source: apps/mizban/hooks/use-events.ts (الگوی react-query query/mutation)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateSurveyTopicValues, UpdateSurveyTopicValues } from '@/bonyad/lib/hosting/validations/survey'

export function useSurveyTopics() {
  return useQuery({
    queryKey: ['survey-topics'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/survey/topics')
      if (!res.ok) throw new Error('خطا در دریافت موضوعات')
      return res.json()
    },
  })
}

export function useCreateSurveyTopic() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateSurveyTopicValues) => {
      const res = await fetch('/api/hosting/survey/topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت موضوع') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['survey-topics'] })
      toast.success('موضوع ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateSurveyTopic(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateSurveyTopicValues) => {
      const res = await fetch(`/api/hosting/survey/topics/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ویرایش موضوع') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['survey-topics'] })
      toast.success('موضوع ویرایش شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteSurveyTopic() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/hosting/survey/topics/${id}`, { method: 'DELETE' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در حذف موضوع') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['survey-topics'] })
      toast.success('انجام شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
