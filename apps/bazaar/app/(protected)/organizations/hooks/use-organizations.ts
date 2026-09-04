'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { OrganizationRow } from '../types'

interface ListResponse {
  success: boolean
  data: OrganizationRow[]
}

async function api(url: string, init?: RequestInit) {
  const res = await fetch(url, init)
  const json = await res.json()
  if (!res.ok) throw new Error(json.error ?? 'خطای سرور')
  return json
}

export function useOrganizations() {
  return useQuery<ListResponse>({
    queryKey: ['bazaar-organizations'],
    queryFn: () => api('/api/organizations'),
  })
}

export function useCreateOrganization() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: unknown) =>
      api('/api/organizations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-organizations'] })
      toast.success('سازمان ایجاد شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function usePatchOrganization() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) =>
      api(`/api/organizations/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['bazaar-organizations'] })
      // سازمان فعال ممکن است همین یکی باشد (مثلاً غیرفعال شد) — سوییچر هم باید تازه شود
      qc.invalidateQueries({ queryKey: ['bazaar-active-org'] })
      toast.success('سازمان بروز شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
