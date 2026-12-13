// Source: apps/mizban/hooks/use-users.ts (الگوی react-query query/mutation)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useReauthRequest } from '@/app/reauth-provider'
import type { CreateTenantValues } from '@/bonyad/lib/hosting/validations/tenant'

export function useTenantsList(params: { page: number; pageSize: number; search: string }) {
  return useQuery({
    queryKey: ['tenants', params],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
        ...(params.search ? { search: params.search } : {}),
      })
      const res = await fetch(`/api/hosting/tenants?${qs.toString()}`)
      if (!res.ok) throw new Error('خطا در دریافت مستأجرها')
      return res.json()
    },
  })
}

export function useCreateTenant() {
  const request = useReauthRequest()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateTenantValues) => {
      const res = await request('/api/hosting/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت مستأجر') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tenants'] })
      toast.success('مستأجر با موفقیت ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSetTenantActive() {
  const request = useReauthRequest()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const res = await request(`/api/hosting/tenants/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در تغییر وضعیت مستأجر') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tenants'] })
      toast.success('وضعیت مستأجر به‌روزرسانی شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useTenantUsers(tenantId: string | null) {
  return useQuery({
    queryKey: ['tenants', tenantId, 'users'],
    enabled: !!tenantId,
    queryFn: async () => {
      const res = await fetch(`/api/hosting/tenants/${tenantId}/users`)
      if (!res.ok) throw new Error('خطا در دریافت کاربران مستأجر')
      return res.json()
    },
  })
}
