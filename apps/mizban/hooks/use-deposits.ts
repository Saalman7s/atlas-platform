// Source: apps/mizban/hooks/use-reception.ts (الگوی react-query mutations)
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateDepositValues, SearchDepositValues } from '@/lib/validations/deposit'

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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deposits'] })
      toast.success('قبض امانت با موفقیت ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSearchDeposits() {
  return useMutation({
    mutationFn: async (data: SearchDepositValues) => {
      const res = await fetch('/api/deposits/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در جست‌وجو')
      return json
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
