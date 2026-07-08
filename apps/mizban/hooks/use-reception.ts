// Source: apps/mizban/hooks/use-events.ts (الگوی react-query mutations)
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { AddMemberValues, CreateGroupValues, LookupValues, UpdatePersonValues } from '@/lib/validations/reception'
import type { AddVehicleValues } from '@/lib/validations/vehicle'

export function useLookupNationalCode() {
  return useMutation({
    mutationFn: async (data: LookupValues) => {
      const res = await fetch('/api/reception/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در جست‌وجو')
      return json
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useCreateGroup() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: CreateGroupValues) => {
      const res = await fetch('/api/reception/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت گروه')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      toast.success('گروه و سرپرست با موفقیت ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAddMember(groupId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: Omit<AddMemberValues, 'groupId'>) => {
      const res = await fetch(`/api/reception/groups/${groupId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت عضو')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      toast.success('عضو با موفقیت ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAssignCards(groupId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/reception/groups/${groupId}/assign-card`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در صدور کارت')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      toast.success('کارت‌ها با موفقیت صادر شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useReassignLostCard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (personId: string) => {
      const res = await fetch(`/api/reception/persons/${personId}/cards/lost`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در تخصیص کارت جدید')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      toast.success('کارت گم‌شده باطل و شماره‌ی جدید صادر شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAddVehicle(groupId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: AddVehicleValues) => {
      const res = await fetch(`/api/reception/groups/${groupId}/vehicles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت خودرو')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      toast.success('خودرو با موفقیت ثبت شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useRemoveVehicle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vehicleId: string) => {
      const res = await fetch(`/api/reception/vehicles/${vehicleId}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در حذف خودرو')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      toast.success('خودرو حذف شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAdmitGroup(groupId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (updates?: Partial<UpdatePersonValues>) => {
      const res = await fetch(`/api/reception/groups/${groupId}/admit`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates ?? {}),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در پذیرش گروه')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('میهمان با موفقیت پذیرش شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useExitGroup() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (groupId: string) => {
      const res = await fetch(`/api/reception/groups/${groupId}/exit`, { method: 'PATCH' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در خروج گروه')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('گروه با موفقیت خارج شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useExitPerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (personId: string) => {
      const res = await fetch(`/api/reception/persons/${personId}/exit`, { method: 'PATCH' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در خروج')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('میهمان با موفقیت خارج شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useCancelPerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (personId: string) => {
      const res = await fetch(`/api/reception/persons/${personId}/cancel`, { method: 'PATCH' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در لغو ثبت میهمان')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('ثبت میهمان لغو شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function usePatchPerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdatePersonValues }) => {
      const res = await fetch(`/api/reception/persons/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ویرایش میهمان')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('اطلاعات میهمان ذخیره شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUploadPersonPhoto() {
  return useMutation({
    mutationFn: async ({ personId, dataUrl }: { personId: string; dataUrl: string }) => {
      const res = await fetch(`/api/reception/persons/${personId}/photo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت عکس')
      return json
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeletePersonPhoto() {
  return useMutation({
    mutationFn: async (personId: string) => {
      const res = await fetch(`/api/reception/persons/${personId}/photo`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در حذف عکس')
      return json
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
