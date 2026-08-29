'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { UserRow } from '../types'

interface ListParams {
  page: number
  search: string
  role: string
}

interface ListResponse {
  success: boolean
  data: { items: UserRow[]; total: number; page: number; limit: number }
}

async function api(url: string, init?: RequestInit) {
  const res = await fetch(url, init)
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطای سرور')
  return json
}

export function useUsers(params: ListParams) {
  const sp = new URLSearchParams({ page: String(params.page), limit: '20' })
  if (params.search) sp.set('search', params.search)
  if (params.role && params.role !== 'all') sp.set('role', params.role)

  return useQuery<ListResponse>({
    queryKey: ['bazaar-users', params],
    queryFn: () => api(`/api/users?${sp}`),
  })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: unknown) =>
      api('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bazaar-users'] }); toast.success('کاربر ایجاد شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function usePatchUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api(`/api/users/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bazaar-users'] }); toast.success('کاربر بروز شد') },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: ({ id, password }: { id: string; password: string }) =>
      api(`/api/users/${id}/password`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) }),
    onSuccess: () => toast.success('رمز عبور تغییر کرد'),
    onError: (e: Error) => toast.error(e.message),
  })
}
