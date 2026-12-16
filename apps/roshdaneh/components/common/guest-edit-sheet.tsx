// Source: apps/mizban/app/dashboard/events/_components/event-form-sheet.tsx (ساختار فرم Sheet)
'use client'

import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { ProvinceCitySelect } from '@atlas/ui'
import { PersonPhotoField } from '@/components/common/person-photo-field'
import { updatePersonSchema, type UpdatePersonValues } from '@/lib/validations/reception'
import { usePatchPerson, useUploadPersonPhoto, useDeletePersonPhoto } from '@/hooks/use-reception'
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
  photoUrl?: string | null
}

export function GuestEditSheet({
  guest,
  onOpenChange,
  onSaved,
  apiBase = 'mizban',
}: {
  guest: GuestEditData | null
  onOpenChange: (open: boolean) => void
  onSaved?: (data: UpdatePersonValues) => void
  apiBase?: 'mizban' | 'hosting'
}) {
  const patchMutation = usePatchPerson()
  const uploadPhoto = useUploadPersonPhoto()
  const deletePhoto = useDeletePersonPhoto()
  const [photoValue, setPhotoValue] = useState<string | null>(null)
  const [initialPhotoUrl, setInitialPhotoUrl] = useState<string | null>(null)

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
      const existingPhotoUrl = guest.photoUrl ? `/api/${apiBase}/reception/persons/${guest.id}/photo` : null
      setPhotoValue(existingPhotoUrl)
      setInitialPhotoUrl(existingPhotoUrl)
    }
  }, [guest, reset])

  async function onSubmit(values: UpdatePersonValues) {
    if (!guest) return
    await patchMutation.mutateAsync({ id: guest.id, data: values })
    if (photoValue !== initialPhotoUrl) {
      if (photoValue?.startsWith('data:')) {
        await uploadPhoto.mutateAsync({ personId: guest.id, dataUrl: photoValue })
      } else if (!photoValue) {
        await deletePhoto.mutateAsync(guest.id)
      }
    }
    onSaved?.(values)
    onOpenChange(false)
  }

  const isSaving = patchMutation.isPending || uploadPhoto.isPending || deletePhoto.isPending

  return (
    <Sheet open={!!guest} onOpenChange={onOpenChange}>
      <SheetContent side="left">
        <SheetHeader>
          <SheetTitle>ویرایش میهمان</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id="guest-edit-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label>عکس</Label>
              <PersonPhotoField value={photoValue} onChange={setPhotoValue} />
            </div>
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
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>انصراف</Button>
          <Button form="guest-edit-form" type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
