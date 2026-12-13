// Source: apps/mizban/hooks/use-events.ts (الگوی react-query query/mutation)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useReauthRequest } from '@/app/reauth-provider'
import type { CreateUserValues, UpdateUserValues } from '@/bonyad/lib/hosting/validations/user'

export function useUsersList(params: { page: number; pageSize: number; search: string }) {
  return useQuery({
    queryKey: ['users', params],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
        ...(params.search ? { search: params.search } : {}),
      })
      const res = await fetch(`/api/hosting/users?${qs.toString()}`)
      if (!res.ok) throw new Error('خطا در دریافت کاربران')
      return res.json()
    },
  })
}

export function useCreateUser() {
  const request = useReauthRequest()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateUserValues) => {
      const res = await request('/api/hosting/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت کاربر') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('کاربر با موفقیت ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateUserAccess() {
  const request = useReauthRequest()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateUserValues & { id: string }) => {
      const res = await request(`/api/hosting/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در به‌روزرسانی دسترسی') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('دسترسی کاربر به‌روزرسانی شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSetUserActive() {
  const request = useReauthRequest()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const res = await request(`/api/hosting/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در تغییر وضعیت کاربر') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('وضعیت کاربر به‌روزرسانی شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateUserName() {
  const request = useReauthRequest()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, fullName }: { id: string; fullName: string }) => {
      const res = await request(`/api/hosting/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ویرایش نام') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('نام کاربر به‌روزرسانی شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateUserPassword() {
  const request = useReauthRequest()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, password }: { id: string; password: string }) => {
      const res = await request(`/api/hosting/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در تغییر کلمه عبور') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('کلمه عبور کاربر تغییر کرد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeleteUser() {
  const request = useReauthRequest()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await request(`/api/hosting/users/${id}`, { method: 'DELETE' })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در حذف کاربر') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('کاربر حذف شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
