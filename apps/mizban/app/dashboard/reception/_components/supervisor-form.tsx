// Source: apps/mizban/app/dashboard/events/_components/event-form-sheet.tsx (ساختار فرم react-hook-form + zod)
'use client'

import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ProvinceCitySelect } from '@atlas/ui'
import { PersonPhotoField } from '@/components/common/person-photo-field'
import { createGroupSchema, type CreateGroupValues } from '@/lib/validations/reception'
import { useCreateGroup, useUploadPersonPhoto } from '@/hooks/use-reception'
import { ageGroupLabels, genderLabels, idDocTypeLabels } from '@/lib/constants/person'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

type Prefill = {
  firstName: string
  lastName: string
  gender: string
  ageGroup: string
  mobile: string
  province: string
  city: string
  address: string
  idDocType: string
} | null

export function SupervisorForm({
  nationalCode,
  prefill = null,
  onSuccess,
}: {
  nationalCode: string
  prefill?: Prefill
  onSuccess: (group: { id: string; code: number; supervisor: unknown; members: unknown[] }) => void
}) {
  const createMutation = useCreateGroup()
  const uploadPhoto = useUploadPersonPhoto()
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null)

  const { register, control, watch, setValue, handleSubmit, reset, formState: { errors } } = useForm<CreateGroupValues>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      nationalCode,
      firstName: prefill?.firstName ?? '',
      lastName: prefill?.lastName ?? '',
      gender: (prefill?.gender as 'MALE' | 'FEMALE') ?? 'MALE',
      ageGroup: (prefill?.ageGroup as 'UNDER_10' | 'OVER_10') ?? 'OVER_10',
      mobile: prefill?.mobile ?? '',
      province: prefill?.province ?? '',
      city: prefill?.city ?? '',
      address: prefill?.address ?? '',
      idDocType: (prefill?.idDocType as CreateGroupValues['idDocType']) ?? 'NATIONAL_CARD',
    },
  })

  useEffect(() => {
    reset((prev) => ({ ...prev, nationalCode }))
  }, [nationalCode, reset])

  async function onSubmit(values: CreateGroupValues) {
    const res = await createMutation.mutateAsync(values)
    let group = res.data
    const supervisorId = (group.supervisor as { id: string } | null)?.id
    if (supervisorId && photoDataUrl) {
      const photoRes = await uploadPhoto.mutateAsync({ personId: supervisorId, dataUrl: photoDataUrl })
      group = { ...group, supervisor: { ...group.supervisor, photoUrl: photoRes.data.photoUrl } }
    }
    onSuccess(group)
  }

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>ثبت گروه جدید — سرپرست</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {prefill && (
            <Alert variant="info">
              <AlertTitle>اطلاعات قبلی این کد ملی بارگذاری شد</AlertTitle>
              <AlertDescription>می‌توانید فیلدها را در صورت نیاز ویرایش کنید.</AlertDescription>
            </Alert>
          )}
          <div className="space-y-1.5">
            <Label>عکس (اختیاری)</Label>
            <PersonPhotoField value={photoDataUrl} onChange={setPhotoDataUrl} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nationalCode">کد ملی</Label>
            <Input id="nationalCode" value={nationalCode} disabled className="font-mono" />
          </div>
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
              <FieldError message={errors.gender?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mobile">موبایل <span className="text-destructive">*</span></Label>
              <Input id="mobile" dir="ltr" placeholder="09xxxxxxxxx" {...register('mobile')} />
              <FieldError message={errors.mobile?.message} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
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
              <FieldError message={errors.ageGroup?.message} />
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
          </div>
          <ProvinceCitySelect
            province={watch('province') ?? ''}
            city={watch('city') ?? ''}
            onProvinceChange={(v) => setValue('province', v)}
            onCityChange={(v) => setValue('city', v)}
            provinceError={errors.province?.message}
            cityError={errors.city?.message}
          />
          <div className="space-y-1.5">
            <Label htmlFor="address">آدرس</Label>
            <Input id="address" {...register('address')} />
          </div>
          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={createMutation.isPending || uploadPhoto.isPending}>
              {createMutation.isPending || uploadPhoto.isPending ? 'در حال ثبت...' : 'ثبت گروه و سرپرست'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
