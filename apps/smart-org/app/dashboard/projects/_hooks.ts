// hook های react-query ی بخش پروژه‌ها — الگو: `app/dashboard/users/_hooks.ts`.
// همه‌ی تماس‌ها به `/api/pm/projects` می‌رود؛ مرورگر هیچ‌وقت خود ERPNext را
// نمی‌بیند (تصمیم §۲ ی PLAN).
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ErpProjectRow } from '@/lib/pm/types'

export interface CreateProjectValues {
  project_name: string
  customer?: string | null
  expected_start_date?: string | null
  expected_end_date?: string | null
}

export interface ProjectsListResponse {
  success: boolean
  data: {
    items: ErpProjectRow[]
    total: number
    canManage: boolean
    viewerRole: string
  }
}

/** پیام خطای فارسی ی خود سرور را نگه می‌دارد (۵۰۳ ی «ERP در دسترس نیست» و بقیه). */
async function readError(res: Response, fallback: string): Promise<Error> {
  try {
    const body = (await res.json()) as { error?: string }
    return new Error(body?.error || fallback)
  } catch {
    return new Error(fallback)
  }
}

export function useProjectsList(params: { page: number; pageSize: number; search: string; status: string }) {
  return useQuery({
    queryKey: ['pm-projects', params],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(params.page),
        pageSize: String(params.pageSize),
        ...(params.search ? { search: params.search } : {}),
        ...(params.status ? { status: params.status } : {}),
      })
      const res = await fetch(`/api/pm/projects?${qs}`)
      if (!res.ok) throw await readError(res, 'خطا در دریافت پروژه‌ها')
      return res.json() as Promise<ProjectsListResponse>
    },
  })
}

export function useCreateProject() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (values: CreateProjectValues) => {
      const res = await fetch('/api/pm/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (!res.ok) throw await readError(res, 'خطا در ساخت پروژه')
      return res.json() as Promise<{ success: boolean; data: ErpProjectRow }>
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pm-projects'] })
      toast.success('پروژه ساخته شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
