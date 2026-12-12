// Source: apps/mizban/hooks/use-events.ts (الگوی react-query query)
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'

export function useSurveyResults(eventId: string) {
  return useQuery({
    queryKey: ['survey-results', eventId],
    queryFn: async () => {
      const res = await fetch(`/api/hosting/survey/results?eventId=${eventId}`)
      if (!res.ok) throw new Error('خطا در دریافت نتایج')
      return res.json()
    },
    enabled: !!eventId,
  })
}

export async function downloadSurveyExport(eventId: string) {
  const res = await fetch(`/api/hosting/survey/export?eventId=${eventId}`)
  if (!res.ok) {
    toast.error('خطا در دریافت خروجی اکسل')
    return
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'survey.xlsx'
  a.click()
  URL.revokeObjectURL(url)
}
