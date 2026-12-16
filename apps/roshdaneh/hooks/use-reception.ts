// Source: apps/mizban/hooks/use-events.ts (الگوی react-query mutations)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { AddMemberValues, CreateGroupValues, GroupScheduleValues, LookupValues, UpdatePersonValues } from '@/lib/validations/reception'
import type { AddVehicleValues } from '@/lib/validations/vehicle'

/**
 * قبض‌های امانت برجای‌مانده‌ی یک فرد — برای هشدار در دیالوگ خروج (تا اپراتور یادش بماند
 * وسیله‌ی امانتی را قبل/هنگام خروج فیزیکاً تحویل بدهد؛ بازگشت در سرویس exitPerson خودکار ثبت می‌شود).
 */
export function usePersonDeposits(personId: string | null, apiBase: 'mizban' | 'hosting' = 'mizban') {
  return useQuery({
    queryKey: ['reception', 'person-deposits', personId],
    queryFn: async () => {
      const res = await fetch(`/api/${apiBase}/reception/persons/${personId}/deposits`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در دریافت امانات')
      return json
    },
    enabled: !!personId,
  })
}

/**
 * قبض‌های امانت یک گروه. پیش‌فرض (بدون options.all): فقط STORED اعضای پذیرش‌شده — برای هشدار
 * قبل از خروج کامل گروه (رفتار قبلی، بدون تغییر). با options.all=true: تاریخچه‌ی کامل امانات
 * (هر وضعیت، صرف‌نظر از وضعیت پذیرش عضو) — برای کارت امانات صفحه‌ی جزئیات گروه.
 */
export function useGroupDeposits(groupId: string | null, options?: { all?: boolean }) {
  const all = options?.all ?? false
  return useQuery({
    queryKey: ['reception', 'group-deposits', groupId, all],
    queryFn: async () => {
      const res = await fetch(`/api/mizban/reception/groups/${groupId}/deposits${all ? '?all=true' : ''}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در دریافت امانات')
      return json
    },
    enabled: !!groupId,
  })
}

export function useLookupNationalCode() {
  return useMutation({
    mutationFn: async (data: LookupValues) => {
      const res = await fetch('/api/mizban/reception/lookup', {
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
      const res = await fetch('/api/mizban/reception/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ثبت گروه')
      return json
    },
    onSuccess: (json) => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      const receiptNumber = json?.data?.depositReceiptNumber
      toast.success(
        receiptNumber
          ? `گروه و سرپرست ثبت شد — شماره قبض امانت مدرک شناسایی: ${receiptNumber}`
          : 'گروه و سرپرست با موفقیت ثبت شد',
        receiptNumber ? { duration: 10000 } : undefined
      )
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useAddMember(groupId: string, apiBase: 'mizban' | 'hosting' = 'mizban') {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: Omit<AddMemberValues, 'groupId'>) => {
      const res = await fetch(`/api/${apiBase}/reception/groups/${groupId}/members`, {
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
      const res = await fetch(`/api/mizban/reception/groups/${groupId}/assign-card`, { method: 'POST' })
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

export function useAssignManualCard() {
  return useMutation({
    mutationFn: async ({ personId, cardNumber }: { personId: string; cardNumber: number }) => {
      const res = await fetch(`/api/mizban/reception/persons/${personId}/assign-card`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardNumber }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در تخصیص کارت')
      return json
    },
  })
}

export function useReassignLostCard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (personId: string) => {
      const res = await fetch(`/api/mizban/reception/persons/${personId}/cards/lost`, { method: 'POST' })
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
      const res = await fetch(`/api/mizban/reception/groups/${groupId}/vehicles`, {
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
      const res = await fetch(`/api/mizban/reception/vehicles/${vehicleId}`, { method: 'DELETE' })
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
      const res = await fetch(`/api/mizban/reception/groups/${groupId}/admit`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates ?? {}),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در پذیرش گروه')
      return json
    },
    onSuccess: (json) => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      const receiptNumber = json?.data?.depositReceiptNumber
      toast.success(
        receiptNumber
          ? `میهمان پذیرش شد — شماره قبض امانت مدرک شناسایی: ${receiptNumber}`
          : 'میهمان با موفقیت پذیرش شد',
        receiptNumber ? { duration: 10000 } : undefined
      )
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useExitGroup() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (groupId: string) => {
      const res = await fetch(`/api/mizban/reception/groups/${groupId}/exit`, { method: 'PATCH' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در خروج گروه')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['deposits'] })
      toast.success('گروه با موفقیت خارج شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useExitPerson(apiBase: 'mizban' | 'hosting' = 'mizban') {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (personId: string) => {
      const res = await fetch(`/api/${apiBase}/reception/persons/${personId}/exit`, { method: 'PATCH' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در خروج')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      qc.invalidateQueries({ queryKey: ['deposits'] })
      toast.success('میهمان با موفقیت خارج شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useCancelPerson(apiBase: 'mizban' | 'hosting' = 'mizban') {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (personId: string) => {
      const res = await fetch(`/api/${apiBase}/reception/persons/${personId}/cancel`, { method: 'PATCH' })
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

export function useUpdateGroupRegistrationStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ groupId, status }: { groupId: string; status: 'REGISTERED' | 'TENTATIVE' | 'NO_SHOW' }) => {
      const res = await fetch(`/api/mizban/reception/groups/${groupId}/registration-status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در تغییر وضعیت ثبت‌نام')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('وضعیت ثبت‌نام گروه تغییر کرد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useUpdateGroupSchedule(groupId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (data: GroupScheduleValues) => {
      const res = await fetch(`/api/mizban/reception/groups/${groupId}/schedule`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در ذخیره‌ی بازه‌ی ورود/خروج')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('بازه‌ی ورود/خروج گروه ذخیره شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function useDeletePerson(apiBase: 'mizban' | 'hosting' = 'mizban') {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (personId: string) => {
      const res = await fetch(`/api/${apiBase}/reception/persons/${personId}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در حذف میهمان')
      return json
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['reception'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast.success('میهمان به‌طور کامل حذف شد')
    },
    onError: (e: Error) => toast.error(e.message),
  })
}

export function usePatchPerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdatePersonValues }) => {
      const res = await fetch(`/api/mizban/reception/persons/${id}`, {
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

export function useUploadPersonPhoto(apiBase: 'mizban' | 'hosting' = 'mizban') {
  return useMutation({
    mutationFn: async ({ personId, dataUrl }: { personId: string; dataUrl: string }) => {
      const res = await fetch(`/api/${apiBase}/reception/persons/${personId}/photo`, {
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
      const res = await fetch(`/api/mizban/reception/persons/${personId}/photo`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'خطا در حذف عکس')
      return json
    },
    onError: (e: Error) => toast.error(e.message),
  })
}
