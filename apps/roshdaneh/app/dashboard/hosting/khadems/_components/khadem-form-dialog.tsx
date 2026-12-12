// Source: apps/mizban/app/dashboard/settings/_components/survey-topics-manager.tsx (الگوی فرم + Dialog)
'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Switch, SwitchWrapper } from '@atlas/ui'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter,
} from '@atlas/ui'
import { createKhademSchema, type CreateKhademValues } from '@/bonyad/lib/hosting/validations/khadem'
import { genderLabels } from '@/bonyad/lib/hosting/constants/person'
import { useKhademDepartmentsFlat } from '@/bonyad/hooks/use-khadem-departments'
import { useCreateKhadem, useUpdateKhadem } from '@/bonyad/hooks/use-khadems'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export type KhademFormData = {
  id?: string
  firstName: string
  lastName: string
  gender: 'MALE' | 'FEMALE'
  mobile: string | null
  khademDepartmentId: string
  isMinor: boolean
}

export function KhademFormDialog({
  khadem,
  onOpenChange,
}: {
  khadem: KhademFormData | null
  onOpenChange: (open: boolean) => void
}) {
  const isEdit = !!khadem?.id
  const { data: departmentsData } = useKhademDepartmentsFlat()
  const departments: { id: string; label: string }[] = departmentsData?.data ?? []

  const createMutation = useCreateKhadem()
  const updateMutation = useUpdateKhadem(khadem?.id ?? '')

  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<CreateKhademValues>({
    resolver: zodResolver(createKhademSchema),
    defaultValues: { firstName: '', lastName: '', gender: 'MALE', mobile: '', khademDepartmentId: '', isMinor: false },
  })

  useEffect(() => {
    if (khadem) {
      reset({
        firstName: khadem.firstName,
        lastName: khadem.lastName,
        gender: khadem.gender,
        mobile: khadem.mobile ?? '',
        khademDepartmentId: khadem.khademDepartmentId,
        isMinor: khadem.isMinor,
      })
    } else {
      reset({ firstName: '', lastName: '', gender: 'MALE', mobile: '', khademDepartmentId: '', isMinor: false })
    }
  }, [khadem, reset])

  async function onSubmit(values: CreateKhademValues) {
    if (isEdit) {
      await updateMutation.mutateAsync(values)
    } else {
      await createMutation.mutateAsync(values)
    }
    onOpenChange(false)
  }

  const pending = createMutation.isPending || updateMutation.isPending

  return (
    <Dialog open={!!khadem} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'ویرایش خادم' : 'افزودن خادم'}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="khadem-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="firstName">نام <span className="text-destructive">*</span></Label>
                <Input id="firstName" {...register('firstName')} />
                <FieldError message={errors.firstName?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">نام‌خانوادگی <span className="text-destructive">*</span></Label>
                <Input id="lastName" {...register('lastName')} />
                <FieldError message={errors.lastName?.message} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="gender">جنسیت <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="gender"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="gender"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(genderLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={errors.gender?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mobile">موبایل</Label>
                <Input id="mobile" {...register('mobile')} placeholder="09xxxxxxxxx" />
                <FieldError message={errors.mobile?.message} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="khademDepartmentId">بخش <span className="text-destructive">*</span></Label>
              <Controller
                control={control}
                name="khademDepartmentId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="khademDepartmentId"><SelectValue placeholder="انتخاب بخش" /></SelectTrigger>
                    <SelectContent>
                      {departments.map((d) => (
                        <SelectItem key={d.id} value={d.id}>{d.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={errors.khademDepartmentId?.message} />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <Label>خادم کودک/نوجوان</Label>
                <p className="text-xs text-muted-foreground">زیر نظر بزرگسالان خدمت می‌کند</p>
              </div>
              <Controller
                control={control}
                name="isMinor"
                render={({ field }) => (
                  <SwitchWrapper className="shrink-0">
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </SwitchWrapper>
                )}
              />
            </div>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>لغو</Button>
          <Button form="khadem-form" type="submit" variant="primary" disabled={pending}>{pending ? 'در حال ذخیره...' : 'ذخیره'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
