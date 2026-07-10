'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export function useSystemSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const res = await fetch('/api/settings')
      if (!res.ok) throw new Error('خطا در دریافت تنظیمات')
      return res.json()
    },
    staleTime: 1000 * 60 * 30,
  })
}

export function useUpdateSystemSettings() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (settings: Array<{ key: string; value: string }>) => {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'خطا در ذخیره تنظیمات')
      }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['settings'] })
      toast.success('تنظیمات ذخیره شد')
    },
    onError: (error: Error) => toast.error(error.message),
  })
}
