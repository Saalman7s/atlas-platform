// react-query hooks for the users feature — scoped to this feature path.
// Source: apps/mizban/hooks/use-users.ts (الگو، سازگار با مدل Membership)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

export interface MemberRow {
  id: string // Membership.id
  role: string
  isActive: boolean
  staffCode: string | null
  jobTitle: string | null
  joinedAt: string
  // کارت ۱۲ — دسترسی مدیریت پروژه جدا از نقش workspace
  pmManager: boolean
  user: { id: string; fullName: string; mobile: string }
}

export interface CreateMemberValues {
  mobile: string
  fullName: string
  password: string
  role: string
  jobTitle?: string
  staffCode?: string
}

export interface EditMemberValues {
  role?: string
  jobTitle?: string | null
  staffCode?: string | null
  pmManager?: boolean
}

// ── Queries ──────────────────────────────────────────────────────────────────

export function useMembersList(params: { page: number; pageSize: number; search: string }) {
  return useQuery({
    queryKey: ['members', params],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
        ...(params.search ? { search: params.search } : {}),
      })
      const res = await fetch(`/api/users?${qs}`)
      if (!res.ok) throw new Error('خطا در دریافت کاربران')
      return res.json() as Promise<{
        success: boolean
        data: {
          items: MemberRow[]
          total: number
          viewerRole: string
          viewerMembershipId: string
        }
      }>
    },
  })
}

// ── Mutations ─────────────────────────────────────────────────────────────────

export function useCreateMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateMemberValues) => {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const e = await res.json()
        throw new Error(e.error || 'خطا در ثبت کاربر')
      }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['members'] })
      toast.success('کاربر با موفقیت اضافه شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useEditMember() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...data }: EditMemberValues & { id: string }) => {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) {
        const e = await res.json()
        throw new Error(e.error || 'خطا در ویرایش اطلاعات')
      }
      return res.json() as Promise<{ success: boolean; data: MemberRow; pmSyncError?: string }>
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['members'] })
      toast.success('اطلاعات عضو به‌روزرسانی شد')
      // همگام‌سازی نقش ERP شکست خورده — ذخیره‌ی خودِ عضو موفق بوده، پس فقط هشدار.
      if (res.pmSyncError) toast.error(`ذخیره شد، ولی همگام‌سازی نقش ERP ناموفق بود: ${res.pmSyncError}`)
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSetMemberActive() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      })
      if (!res.ok) {
        const e = await res.json()
        throw new Error(e.error || 'خطا در تغییر وضعیت')
      }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['members'] })
      toast.success('وضعیت کاربر تغییر کرد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useResetPassword() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, password }: { id: string; password: string }) => {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (!res.ok) {
        const e = await res.json()
        throw new Error(e.error || 'خطا در تغییر رمز عبور')
      }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['members'] })
      toast.success('رمز عبور تغییر کرد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
