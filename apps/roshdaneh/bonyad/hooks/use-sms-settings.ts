// Source: apps/mizban/hooks/use-system-settings.ts (الگوی react-query mutation)
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { UpdateSmsSettingsValues, UpdateSurveySettingsValues, TestSmsValues } from '@/bonyad/lib/hosting/validations/sms'

export function useUpdateSmsSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateSmsSettingsValues) => {
      const res = await fetch('/api/hosting/settings/sms', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ذخیره تنظیمات پیامک') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] })
      toast.success('تنظیمات پیامک با موفقیت ذخیره شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateSurveySettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateSurveySettingsValues) => {
      const res = await fetch('/api/hosting/settings/survey', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ذخیره تنظیمات') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] })
      toast.success('تنظیمات با موفقیت ذخیره شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSendTestSms() {
  return useMutation({
    mutationFn: async (data: TestSmsValues) => {
      const res = await fetch('/api/hosting/sms/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'ارسال ناموفق بود') }
      return res.json()
    },
    onSuccess: () => toast.success('پیامک تست ارسال شد'),
    onError: (e: Error) => toast.error(e.message),
  })
}
