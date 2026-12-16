// Source: apps/mizban/app/dashboard/reception/_components/supervisor-form.tsx (ساختار فرم react-hook-form + zod)
'use client'

import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { PersonPhotoField } from '@/components/common/person-photo-field'
import { addMemberFormSchema, type AddMemberFormValues } from '@/lib/validations/reception'
import { useAddMember, useUploadPersonPhoto } from '@/hooks/use-reception'
import { ageGroupLabels, genderLabels } from '@/lib/constants/person'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function MemberForm({
  groupId,
  onCancel,
  onAdded,
  apiBase = 'mizban',
}: {
  groupId: string
  onCancel: () => void
  onAdded: (member: unknown) => void
  apiBase?: 'mizban' | 'hosting'
}) {
  const addMutation = useAddMember(groupId, apiBase)
  const uploadPhoto = useUploadPersonPhoto(apiBase)
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null)

  const { register, control, handleSubmit, formState: { errors } } = useForm<AddMemberFormValues>({
    resolver: zodResolver(addMemberFormSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      gender: 'MALE',
      ageGroup: 'OVER_10',
      relationToSupervisor: '',
      mobile: '',
      nationalCode: '',
    },
  })

  async function onSubmit(values: AddMemberFormValues) {
    const res = await addMutation.mutateAsync(values)
    let member = res.data as { id: string; photoUrl?: string | null }
    if (photoDataUrl) {
      const photoRes = await uploadPhoto.mutateAsync({ personId: member.id, dataUrl: photoDataUrl })
      member = { ...member, photoUrl: photoRes.data.photoUrl }
    }
    onAdded(member)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 border-t border-border pt-4">
      <div className="space-y-1.5">
        <Label>عکس (اختیاری)</Label>
        <PersonPhotoField value={photoDataUrl} onChange={setPhotoDataUrl} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="memberFirstName">نام <span className="text-destructive">*</span></Label>
          <Input id="memberFirstName" {...register('firstName')} />
          <FieldError message={errors.firstName?.message} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="memberLastName">نام‌خانوادگی <span className="text-destructive">*</span></Label>
          <Input id="memberLastName" {...register('lastName')} />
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
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="memberRelation">نسبت با سرپرست</Label>
          <Input id="memberRelation" {...register('relationToSupervisor')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="memberNationalCode">کد ملی (اختیاری)</Label>
          <Input id="memberNationalCode" inputMode="numeric" maxLength={10} dir="ltr" {...register('nationalCode')} />
          <FieldError message={errors.nationalCode?.message} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="memberMobile">شماره موبایل (اختیاری)</Label>
          <Input id="memberMobile" dir="ltr" placeholder="09xxxxxxxxx" {...register('mobile')} />
          <FieldError message={errors.mobile?.message} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>انصراف</Button>
        <Button type="submit" variant="primary" disabled={addMutation.isPending || uploadPhoto.isPending}>
          {addMutation.isPending || uploadPhoto.isPending ? 'در حال ثبت...' : 'ثبت عضو'}
        </Button>
      </div>
    </form>
  )
}
