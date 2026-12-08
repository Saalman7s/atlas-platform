// Source: apps/mizban/hooks/use-survey-topics.ts (الگوی react-query query/mutation)
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type {
  CreateKhademDepartmentValues,
  UpdateKhademDepartmentValues,
} from '@/bonyad/lib/hosting/validations/khadem-department'

export function useKhademDepartmentsTree() {
  return useQuery({
    queryKey: ['khadem-departments'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/khadem-departments')
      if (!res.ok) throw new Error('خطا در دریافت بخش‌ها')
      return res.json()
    },
  })
}

export function useKhademDepartmentsFlat() {
  return useQuery({
    queryKey: ['khadem-departments', 'flat'],
    queryFn: async () => {
      const res = await fetch('/api/hosting/khadem-departments/flat')
      if (!res.ok) throw new Error('خطا در دریافت بخش‌ها')
      return res.json()
    },
  })
}

export function useSupervisorCandidates(departmentId: string | null) {
  return useQuery({
    queryKey: ['khadem-departments', departmentId, 'supervisor-candidates'],
    enabled: !!departmentId,
    queryFn: async () => {
      const res = await fetch(`/api/hosting/khadem-departments/${departmentId}/supervisor-candidates`)
      if (!res.ok) throw new Error('خطا در دریافت فهرست خادمان')
      return res.json()
    },
  })
}

export function useCreateKhademDepartment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateKhademDepartmentValues) => {
      const res = await fetch('/api/hosting/khadem-departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ثبت بخش') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['khadem-departments'] })
      toast.success('بخش ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateKhademDepartment(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: UpdateKhademDepartmentValues) => {
      const res = await fetch(`/api/hosting/khadem-departments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در ویرایش بخش') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['khadem-departments'] })
      toast.success('بخش ویرایش شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useToggleDepartmentActive() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const res = await fetch(`/api/hosting/khadem-departments/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در تغییر وضعیت') }
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['khadem-departments'] }),
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useSetDepartmentSupervisor(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (supervisorId: string | null) => {
      const res = await fetch(`/api/hosting/khadem-departments/${id}/supervisor`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ supervisorId }),
      })
      if (!res.ok) { const e = await res.json(); throw new Error(e.error || 'خطا در تنظیم سرپرست') }
      return res.json()
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['khadem-departments'] })
      toast.success('سرپرست بخش به‌روزرسانی شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
