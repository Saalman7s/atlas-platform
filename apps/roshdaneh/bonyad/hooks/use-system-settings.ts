// Source: apps/mizban/hooks/use-events.ts (الگوی react-query query/mutation)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { UpdateSettingsValues } from '@/bonyad/lib/hosting/validations/settings'

export function useSystemSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/settings')
      if (!res.ok) throw new Error('خطا در دریافت تنظیمات')
      return res.json()
    },
  })
}

export function useUpdateSystemSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateSettingsValues) => {
      const res = await fetch('/api/hosting/settings', {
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
