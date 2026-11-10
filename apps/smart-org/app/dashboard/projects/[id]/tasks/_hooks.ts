// hook های react-query ی نمای تسک — الگو: `app/dashboard/projects/_hooks.ts`
// (کارت ۶) که خودش از `app/dashboard/users/_hooks.ts` آمده.
//
// همه‌ی تماس‌ها به `/api/pm/tasks/**` می‌رود؛ مرورگر هیچ‌وقت خود ERPNext را
// نمی‌بیند (تصمیم §۲ ی PLAN).
//
// ⚠️ هیچ mutation ی این فایل حالتِ محلی را «حقیقت» نمی‌گیرد: پاسخ هر PATCH ردیفِ
// تازه‌خوانده‌ی سرور است و پس از آن هم فهرست و هم تخته باطل می‌شوند — چون ثبت
// Timesheet ی submit‌شده می‌تواند `status` و `actual_time` را بی خبر ما عوض کند
// (سنجیده‌ی SMO-M42).
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ErpTaskPriority, ErpTaskRow, ErpTaskStatus } from '@/lib/pm/types'

export interface TaskFormValues {
  subject: string
  priority: ErpTaskPriority
  exp_start_date?: string | null
  exp_end_date?: string | null
  expected_time?: number | null
  parent_task?: string | null
  atlas_target_value?: string | null
  atlas_expected_output?: string | null
  atlas_session_code?: string | null
  atlas_unit?: string | null
}

export interface AssignableUser {
  erpUser: string
  fullName: string
  jobTitle: string | null
}

interface TaskListData {
  items: ErpTaskRow[]
  total: number
  canManage: boolean
  viewerRole: string
  erpUser: string
}

interface TaskBoardData {
  items: ErpTaskRow[]
  truncated: boolean
  limit: number
  canManage: boolean
  erpUser: string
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

export interface TaskListParams {
  project: string
  page: number
  pageSize: number
  search: string
  status: string
  priority: string
  assignedToMe: boolean
}

export function useTasksList(params: TaskListParams) {
  return useQuery({
    queryKey: ['pm-tasks', params],
    queryFn: async () => {
      const qs = new URLSearchParams({
        project: params.project,
        page: String(params.page),
        pageSize: String(params.pageSize),
        ...(params.search ? { search: params.search } : {}),
        ...(params.status ? { status: params.status } : {}),
        ...(params.priority ? { priority: params.priority } : {}),
        ...(params.assignedToMe ? { assignedToMe: '1' } : {}),
      })
      const res = await fetch(`/api/pm/tasks?${qs}`)
      if (!res.ok) throw await readError(res, 'خطا در دریافت تسک‌ها')
      return (await res.json()) as { success: boolean; data: TaskListData }
    },
  })
}

/** تخته‌ی کانبان: همه‌ی تسک‌های پروژه، بی صفحه‌بندی (با سقف سمت سرور). */
export function useTaskBoard(project: string) {
  return useQuery({
    queryKey: ['pm-task-board', project],
    queryFn: async () => {
      const qs = new URLSearchParams({ board: '1', project })
      const res = await fetch(`/api/pm/tasks?${qs}`)
      if (!res.ok) throw await readError(res, 'خطا در دریافت تخته‌ی تسک‌ها')
      return (await res.json()) as { success: boolean; data: TaskBoardData }
    },
  })
}

/** کاربرهای قابل‌واگذاری — فقط وقتی دیالوگ واگذاری باز است (`enabled`). */
export function useAssignableUsers(enabled: boolean) {
  return useQuery({
    queryKey: ['pm-task-assignees'],
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await fetch('/api/pm/tasks?assignees=1')
      if (!res.ok) throw await readError(res, 'خطا در دریافت فهرست کاربرها')
      return (await res.json()) as { success: boolean; data: { items: AssignableUser[] } }
    },
  })
}

/** باطل‌کردن هر دو نما — فهرست و تخته یک داده را از دو زاویه نشان می‌دهند. */
function useInvalidateTasks() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['pm-tasks'] })
    qc.invalidateQueries({ queryKey: ['pm-task-board'] })
  }
}

export function useCreateTask(project: string) {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: async (values: TaskFormValues) => {
      const res = await fetch('/api/pm/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, project }),
      })
      if (!res.ok) throw await readError(res, 'خطا در ساخت تسک')
      return (await res.json()) as { success: boolean; data: ErpTaskRow }
    },
    onSuccess: () => {
      invalidate()
      toast.success('تسک ساخته شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateTask() {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: async ({ name, values }: { name: string; values: TaskFormValues }) => {
      const res = await fetch(`/api/pm/tasks/${encodeURIComponent(name)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (!res.ok) throw await readError(res, 'خطا در ویرایش تسک')
      return (await res.json()) as { success: boolean; data: ErpTaskRow }
    },
    onSuccess: () => {
      invalidate()
      toast.success('تسک ذخیره شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

/**
 * تغییر وضعیت (کشیدن کارت). **بی خطای toast ی خودکار** — صدازننده باید اول کارت
 * را سر جایش برگرداند و بعد پیام بدهد، پس `onError` این‌جا گذاشته نمی‌شود.
 */
export function useSetTaskStatus() {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: async ({ name, status }: { name: string; status: ErpTaskStatus }) => {
      const res = await fetch(`/api/pm/tasks/${encodeURIComponent(name)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) throw await readError(res, 'خطا در تغییر وضعیت تسک')
      return (await res.json()) as { success: boolean; data: ErpTaskRow }
    },
    onSuccess: () => invalidate(),
  })
}

export function useAssignTask() {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: async ({ name, erpUser }: { name: string; erpUser: string }) => {
      const res = await fetch(`/api/pm/tasks/${encodeURIComponent(name)}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ erpUser }),
      })
      if (!res.ok) throw await readError(res, 'خطا در واگذاری تسک')
      return (await res.json()) as { success: boolean; data: ErpTaskRow }
    },
    onSuccess: () => {
      invalidate()
      toast.success('تسک واگذار شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUnassignTask() {
  const invalidate = useInvalidateTasks()
  return useMutation({
    mutationFn: async ({ name, erpUser }: { name: string; erpUser: string }) => {
      const qs = new URLSearchParams({ erpUser })
      const res = await fetch(`/api/pm/tasks/${encodeURIComponent(name)}/assign?${qs}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw await readError(res, 'خطا در لغو واگذاری')
      return (await res.json()) as { success: boolean; data: ErpTaskRow }
    },
    onSuccess: () => {
      invalidate()
      toast.success('واگذاری برداشته شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
