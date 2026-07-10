import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface InstallmentFilters {
  page?: number
  limit?: number
  search?: string
  status?: string
  overdue?: boolean
  creditId?: string
}

export function useInstallmentList(filters: InstallmentFilters = {}) {
  const { page = 1, limit = 20, search = '', status = '', overdue = false, creditId = '' } = filters
  return useQuery({
    queryKey: ['installments', { page, limit, search, status, overdue, creditId }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      if (search) params.set('search', search)
      if (status) params.set('status', status)
      if (overdue) params.set('overdue', 'true')
      if (creditId) params.set('creditId', creditId)
      const res = await fetch(`/api/installments?${params}`)
      if (!res.ok) throw new Error('خطا در دریافت اقساط')
      return res.json()
    },
  })
}

export function useInstallmentStats() {
  return useQuery({
    queryKey: ['installments', 'stats'],
    queryFn: async () => {
      const res = await fetch('/api/installments/stats')
      if (!res.ok) throw new Error('خطا در دریافت آمار')
      return res.json()
    },
  })
}

export function useInstallment(id: string) {
  return useQuery({
    queryKey: ['installments', id],
    queryFn: async () => {
      const res = await fetch(`/api/installments/${id}`)
      if (!res.ok) throw new Error('خطا در دریافت قسط')
      return res.json()
    },
    enabled: !!id,
  })
}

export function useUpdateInstallmentStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status, paidAmount, paymentDate, payAll }: {
      id: string
      status?: string
      paidAmount?: number
      paymentDate?: string
      payAll?: boolean
    }) => {
      const isPayment = paidAmount !== undefined || payAll
      const res = await fetch(`/api/installments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isPayment ? { paidAmount, paymentDate, payAll } : { status }
        ),
      })
      if (!res.ok) {
        let errorMessage = 'خطا در ثبت پرداخت'
        try {
          const err = await res.json()
          errorMessage = err.error || errorMessage
        } catch {
          errorMessage = `خطای سرور (${res.status})`
        }
        throw new Error(errorMessage)
      }
      
      try {
        return await res.json()
      } catch (e) {
        throw new Error('خطا در دریافت پاسخ سرور')
      }
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['installments'] })
      queryClient.invalidateQueries({ queryKey: ['credits'] })
      toast.success(vars.paidAmount !== undefined ? 'پرداخت با موفقیت ثبت شد' : 'وضعیت قسط بروزرسانی شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
