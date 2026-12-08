// Source: apps/mizban/hooks/use-events.ts (الگوی react-query query/mutation)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateSmsCampaignValues } from '@/bonyad/lib/hosting/validations/sms'

export function useCampaigns(eventId: string) {
  return useQuery({
    queryKey: ['sms-campaigns', eventId],
    queryFn: async () => {
      const res = await fetch(`/api/hosting/sms/campaigns?eventId=${eventId}`)
      if (!res.ok) throw new Error('خطا در دریافت کمپین‌ها')
      return res.json()
    },
    enabled: !!eventId,
  })
}

export function useCampaignFunnel(campaignId: string | null) {
  return useQuery({
    queryKey: ['sms-campaign-funnel', campaignId],
    queryFn: async () => {
      const res = await fetch(`/api/hosting/sms/campaigns/${campaignId}/funnel`)
      if (!res.ok) throw new Error('خطا در دریافت قیف')
      return res.json()
    },
    enabled: !!campaignId,
  })
}

export function useCreateCampaign(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateSmsCampaignValues) => {
      const res = await fetch('/api/hosting/sms/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ارسال کمپین') }
      return res.json()
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['sms-campaigns', eventId] })
      toast.success(`ارسال شد: ${result.data.sentCount} موفق، ${result.data.failedCount} ناموفق`)
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
