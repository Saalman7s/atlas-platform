// Source: apps/mizban/app/dashboard/events/_components/event-form-sheet.tsx (ساختار فرم Sheet)
'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ProvinceCitySelect } from '@atlas/ui'
import { updatePersonSchema, type UpdatePersonValues } from '@/lib/validations/reception'
import { usePatchPerson } from '@/hooks/use-reception'
import { ageGroupLabels, genderLabels, idDocTypeLabels } from '@/lib/constants/person'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export interface GuestEditData {
  id: string
  firstName: string
  lastName: string
  gender: string
  ageGroup: string
  relationToSupervisor?: string | null
  nationalCode?: string | null
  mobile?: string | null
  province?: string | null
  city?: string | null
  address?: string | null
  idDocType?: string | null
  isSupervisor?: boolean
}

export function GuestEditSheet({
  guest,
  onOpenChange,
  onSaved,
}: {
  guest: GuestEditData | null
  onOpenChange: (open: boolean) => void
  onSaved?: (data: UpdatePersonValues) => void
}) {
  const patchMutation = usePatchPerson()

  const { register, control, watch, setValue, handleSubmit, reset, formState: { errors } } = useForm<UpdatePersonValues>({
    resolver: zodResolver(updatePersonSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      gender: 'MALE',
      ageGroup: 'OVER_10',
      relationToSupervisor: '',
      nationalCode: '',
      mobile: '',
      province: '',
      city: '',
      address: '',
      idDocType: 'NATIONAL_CARD',
    },
  })

  useEffect(() => {
    if (guest) {
      reset({
        firstName: guest.firstName,
        lastName: guest.lastName,
        gender: guest.gender as 'MALE' | 'FEMALE',
        ageGroup: guest.ageGroup as 'UNDER_10' | 'OVER_10',
        relationToSupervisor: guest.relationToSupervisor ?? '',
        nationalCode: guest.nationalCode ?? '',
        mobile: guest.mobile ?? '',
        province: guest.province ?? '',
        city: guest.city ?? '',
        address: guest.address ?? '',
        idDocType: (guest.idDocType as UpdatePersonValues['idDocType']) ?? 'NATIONAL_CARD',
      })
    }
  }, [guest, reset])

  async function onSubmit(values: UpdatePersonValues) {
    if (!guest) return
    await patchMutation.mutateAsync({ id: guest.id, data: values })
    onSaved?.(values)
    onOpenChange(false)
  }

  return (
    <Sheet open={!!guest} onOpenChange={onOpenChange}>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>ویرایش میهمان</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id="guest-edit-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ge-firstName">نام <span className="text-destructive">*</span></Label>
                <Input id="ge-firstName" {...register('firstName')} />
                <FieldError message={errors.firstName?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ge-lastName">نام‌خانوادگی <span className="text-destructive">*</span></Label>
                <Input id="ge-lastName" {...register('lastName')} />
                <FieldError message={errors.lastName?.message} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>جنسیت <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="gender"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(genderLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label>رده‌ی سنی <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="ageGroup"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(ageGroupLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
            {!guest?.isSupervisor && (
              <div className="space-y-1.5">
                <Label htmlFor="ge-relation">نسبت با سرپرست</Label>
                <Input id="ge-relation" {...register('relationToSupervisor')} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ge-nationalCode">کد ملی</Label>
                <Input id="ge-nationalCode" inputMode="numeric" maxLength={10} dir="ltr" {...register('nationalCode')} />
                <FieldError message={errors.nationalCode?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ge-mobile">موبایل</Label>
                <Input id="ge-mobile" dir="ltr" placeholder="09xxxxxxxxx" {...register('mobile')} />
                <FieldError message={errors.mobile?.message} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>نوع مدرک شناسایی</Label>
              <Controller
                control={control}
                name="idDocType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(idDocTypeLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <ProvinceCitySelect
              province={watch('province') ?? ''}
              city={watch('city') ?? ''}
              onProvinceChange={(v) => setValue('province', v)}
              onCityChange={(v) => setValue('city', v)}
            />
            <div className="space-y-1.5">
              <Label htmlFor="ge-address">آدرس</Label>
              <Input id="ge-address" {...register('address')} />
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={patchMutation.isPending}>انصراف</Button>
          <Button form="guest-edit-form" type="submit" variant="primary" disabled={patchMutation.isPending}>
            {patchMutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
