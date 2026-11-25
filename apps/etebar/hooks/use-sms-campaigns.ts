// hooks/use-sms-campaigns.ts — ETB-M28 کارت ۰۷
// کپی از apps/etebar/hooks/use-promotions.ts؛ تفاوت‌ها:
//   - endpoint: /api/sms/campaigns و /api/sms/recipients/preview
//   - mutation ساخت نیاز به selection (RecipientSelectionInput) علاوه بر داده ابرداده دارد
//   - useSmsCampaignNext برای حلقهٔ پیشرفت (کارت ۰۷)؛ invalidate بعد از done
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateSmsCampaignValues } from '@/lib/validations/sms'
import type { RecipientSelectionInput } from '@/lib/sms/recipients'

export interface SmsCampaignFilters {
  page?: number
  limit?: number
  status?: string
}

const QUERY_KEY = ['sms-campaigns'] as const

export function useSmsCampaignList(filters: SmsCampaignFilters = {}) {
  const { page = 1, limit = 20, status = '' } = filters
  return useQuery({
    queryKey: [...QUERY_KEY, { page, limit, status }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (status) params.set('status', status)
      const res = await fetch(`/api/sms/campaigns?${params}`)
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as { error?: string }).error || 'خطا در دریافت کمپین‌ها') }
      return res.json()
    },
  })
}

export function useSmsCampaign(id: string) {
  return useQuery({
    queryKey: [...QUERY_KEY, id],
    queryFn: async () => {
      const res = await fetch(`/api/sms/campaigns/${id}`)
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as { error?: string }).error || 'خطا در دریافت کمپین') }
      return res.json()
    },
    enabled: !!id,
  })
}

export function useSmsCampaignRecipients(id: string, filters: { page?: number; limit?: number; status?: string } = {}) {
  const { page = 1, limit = 20, status = '' } = filters
  return useQuery({
    queryKey: [...QUERY_KEY, id, 'recipients', { page, limit, status }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (status) params.set('status', status)
      const res = await fetch(`/api/sms/campaigns/${id}?${params}`)
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as { error?: string }).error || 'خطا در دریافت گیرندگان') }
      return res.json()
    },
    enabled: !!id,
  })
}

export interface CreateSmsCampaignPayload {
  campaign: CreateSmsCampaignValues
  selection: RecipientSelectionInput
}

export function useCreateSmsCampaign() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ campaign, selection }: CreateSmsCampaignPayload) => {
      const res = await fetch('/api/sms/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...campaign, selection }),
      })
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as { error?: string }).error || 'خطا در ساخت کمپین') }
      return res.json()
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QUERY_KEY }) },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function usePreviewRecipients() {
  return useMutation({
    mutationFn: async (selection: RecipientSelectionInput) => {
      const res = await fetch('/api/sms/recipients/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selection),
      })
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as { error?: string }).error || 'خطا در پیش‌نمایش گیرندگان') }
      return res.json()
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSmsCampaignNext() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, overrideWindow = false }: { id: string; overrideWindow?: boolean }) => {
      const res = await fetch(`/api/sms/campaigns/${id}/next`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ overrideWindow }),
      })
      if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error((e as { error?: string }).error || 'خطا در ارسال مرحله بعد') }
      return res.json()
    },
    onSuccess: (data) => {
      if (data?.data?.done) {
        qc.invalidateQueries({ queryKey: QUERY_KEY })
      }
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
