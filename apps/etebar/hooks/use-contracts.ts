import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { CreateContractValues, UpdateContractValues } from '@/lib/validations/contract'

export interface ContractFilters {
  page?: number
  limit?: number
  search?: string
  type?: string
  status?: string
  supplierId?: string
  sortBy?: string
  sortOrder?: string
}

export function useContractList(filters: ContractFilters = {}) {
  const { page = 1, limit = 10, search = '', type = '', status = '', supplierId = '', sortBy = 'createdAt', sortOrder = 'desc' } = filters
  return useQuery({
    queryKey: ['contracts', { page, limit, search, type, status, supplierId, sortBy, sortOrder }],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), sortBy, sortOrder })
      if (search) params.set('search', search)
      if (type) params.set('type', type)
      if (status) params.set('status', status)
      if (supplierId) params.set('supplierId', supplierId)
      const res = await fetch(`/api/contracts?${params}`)
      if (!res.ok) throw new Error('خطا در دریافت قراردادها')
      return res.json()
    },
  })
}

export function useContract(id: string) {
  return useQuery({
    queryKey: ['contracts', id],
    queryFn: async () => {
      const res = await fetch(`/api/contracts/${id}`)
      if (!res.ok) throw new Error('خطا در دریافت قرارداد')
      return res.json()
    },
    enabled: !!id,
  })
}

export function useContractStats() {
  return useQuery({
    queryKey: ['contracts', 'stats'],
    queryFn: async () => {
      const res = await fetch('/api/contracts/stats')
      if (!res.ok) throw new Error('خطا در دریافت آمار')
      return res.json()
    },
  })
}

export function useCreateContract() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateContractValues) => {
      const res = await fetch('/api/contracts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت') }
      return res.json()
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contracts'] }); toast.success('قرارداد با موفقیت ثبت شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateContract() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateContractValues }) => {
      const res = await fetch(`/api/contracts/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در بروزرسانی') }
      return res.json()
    },
    onSuccess: (_, vars) => { qc.invalidateQueries({ queryKey: ['contracts'] }); qc.invalidateQueries({ queryKey: ['contracts', vars.id] }); toast.success('قرارداد بروزرسانی شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteContract() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/contracts/${id}`, { method: 'DELETE' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در حذف') }
      return res.json()
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contracts'] }); toast.success('قرارداد حذف شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useChangeContractStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status, reason }: { id: string; status: string; reason?: string }) => {
      const res = await fetch(`/api/contracts/${id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, reason }) })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در تغییر وضعیت') }
      return res.json()
    },
    onSuccess: (_, vars) => { qc.invalidateQueries({ queryKey: ['contracts'] }); qc.invalidateQueries({ queryKey: ['contracts', vars.id] }); toast.success('وضعیت قرارداد تغییر کرد') },
    onError: (e: Error) => toast.error(e.message),
  })
}
