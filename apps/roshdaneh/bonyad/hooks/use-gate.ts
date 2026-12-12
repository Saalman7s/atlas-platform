// Source: apps/mizban/hooks/use-reception.ts (الگوی react-query mutation)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { GateExitValues, RegisterEntryValues, ScanCardValues } from '@/bonyad/lib/hosting/validations/gate'

export interface EntriesListParams {
  search?: string
  direction?: string
  gender?: string
  personType?: string
  sortBy?: string
  sortOrder?: string
  page: number
  pageSize: number
}

export function useEntriesList(params: EntriesListParams) {
  return useQuery({
    queryKey: ['gate', 'entries', params],
    queryFn: async () => {
      const qs = new URLSearchParams({ page: String(params.page), pageSize: String(params.pageSize) })
      if (params.search) qs.set('search', params.search)
      if (params.direction) qs.set('direction', params.direction)
      if (params.gender) qs.set('gender', params.gender)
      if (params.personType) qs.set('personType', params.personType)
      if (params.sortBy) qs.set('sortBy', params.sortBy)
      if (params.sortOrder) qs.set('sortOrder', params.sortOrder)
      const res = await fetch(`/api/hosting/gate/entries?${qs}`)
      if (!res.ok) throw new Error('خطا در دریافت فهرست تردد')
      return res.json()
    },
  })
}

export function useRegisterEntry() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: RegisterEntryValues) => {
      const res = await fetch('/api/hosting/gate/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت ورود')
      return json
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['gate', 'entries'] }),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useScanCard() {
  return useMutation({
    mutationFn: async (data: ScanCardValues) => {
      const res = await fetch('/api/hosting/gate/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در اسکن کارت')
      return json
    },
  })
}

export function useGateExit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: GateExitValues) => {
      const res = await fetch('/api/hosting/gate/exits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت خروج')
      return json
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['gate', 'entries'] }),
    onError: (e: Error) => toast.error(e.message),
  })
}
