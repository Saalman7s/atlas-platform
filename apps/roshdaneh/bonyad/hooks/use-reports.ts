// Source: apps/mizban/hooks/use-events.ts (الگوی react-query query/mutation)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export function useFinalReport(eventId: string) {
  return useQuery({
    queryKey: ['reports', eventId],
    queryFn: async () => {
      const res = await fetch(`/api/hosting/reports/${eventId}`)
      if (!res.ok) throw new Error('خطا در دریافت گزارش')
      return res.json()
    },
    enabled: !!eventId,
  })
}

export function useSaveReportSections(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (sections: string[]) => {
      const res = await fetch(`/api/hosting/reports/${eventId}/sections`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sections }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ذخیره') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reports', eventId] })
      toast.success('بخش‌های گزارش ذخیره شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export async function downloadReportExport(eventId: string, kind: 'groups' | 'phones', filename: string) {
  const res = await fetch(`/api/hosting/reports/${eventId}/export/${kind}`)
  if (!res.ok) {
    toast.error('خطا در دریافت خروجی اکسل')
    return
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
