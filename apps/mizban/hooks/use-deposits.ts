// Source: apps/mizban/hooks/use-reception.ts (الگوی react-query mutations) + apps/mizban/hooks/use-dashboard.ts (query سمت سرور)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateDepositValues } from '@/lib/validations/deposit'

export function useDepositsList(params: { status?: string; search?: string; page: number; pageSize: number }) {
  return useQuery({
    queryKey: ['deposits', 'list', params],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
        ...(params.status ? { status: params.status } : {}),
        ...(params.search ? { search: params.search } : {}),
      })
      const res = await fetch(`/api/deposits?${qs}`)
      if (!res.ok) throw new Error('خطا در دریافت فهرست امانات')
      return res.json()
    },
  })
}

export function useCreateDeposit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateDepositValues) => {
      const res = await fetch('/api/deposits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت قبض امانت')
      return json
    },
    onSuccess: (res: { data: { id: string; receiptNumber: number } }) => {
      qc.invalidateQueries({ queryKey: ['deposits'] })
      toast.success(`قبض امانت شماره ${res.data.receiptNumber} با موفقیت ثبت شد`, {
        action: {
          label: 'چاپ قبض',
          onClick: () => window.open(`/dashboard/deposits/${res.data.id}/print`, '_blank'),
        },
      })
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useReturnDeposit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/deposits/${id}/return`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در بازگشت امانت')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deposits'] })
      toast.success('امانت با موفقیت بازگشت داده شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export type PresentPerson = {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  mobile: string | null
  photoUrl: string | null
  group: { id: string; code: number }
  card: { number: number } | null
}

export function useSearchPresentPersons(query: string) {
  return useQuery({
    queryKey: ['deposits', 'persons-search', query],
    queryFn: async (): Promise<{ success: boolean; data: PresentPerson[] }> => {
      const res = await fetch(`/api/deposits/persons/search?q=${encodeURIComponent(query)}`)
      if (!res.ok) throw new Error('خطا در جست‌وجوی میهمان')
      return res.json()
    },
    enabled: query.trim().length >= 2,
  })
}
