// hooks/use-sms-settings.ts — ETB-M28 کارت ۰۵
// کپی از apps/mizban/hooks/use-sms-settings.ts؛ تفاوت‌ها:
//   - useQuery برای خواندن اضافه شده (mizban این را در useSystemSettings داشت که به SystemSetting وصل بود)
//   - query key از الگوی use-promotions.ts تبعیت می‌کند
//   - فقط endpoints اختاری: /api/settings/sms و /api/sms/test
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { UpdateSmsSettingsValues, TestSmsValues } from '@/lib/validations/sms'
import type { SmsSettingsForApi } from '@/lib/sms/settings'

const QUERY_KEY = ['sms-settings'] as const

export function useSmsSettings() {
  return useQuery<SmsSettingsForApi>({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await fetch('/api/settings/sms')
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error((e as { error?: string }).error || 'خطا در دریافت تنظیمات پیامک')
      }
      const body = await res.json()
      return body.data as SmsSettingsForApi
    },
  })
}

export function useUpdateSmsSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateSmsSettingsValues) => {
      const res = await fetch('/api/settings/sms', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error((e as { error?: string }).error || 'خطا در ذخیره تنظیمات پیامک')
      }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QUERY_KEY })
      toast.success('تنظیمات پیامک با موفقیت ذخیره شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSendTestSms() {
  return useMutation({
    mutationFn: async (data: TestSmsValues) => {
      const res = await fetch('/api/sms/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const e = await res.json().catch(() => ({}))
        throw new Error((e as { error?: string }).error || 'ارسال ناموفق بود')
      }
      return res.json()
    },
    onSuccess: () => toast.success('پیامک تست ارسال شد'),
    onError: (e: Error) => toast.error(e.message),
  })
}
