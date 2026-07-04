// Source: apps/mizban/app/dashboard/users/_components/user-form-dialog.tsx
'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { venueTypeLabels } from '@/lib/constants/tenant'
import { createTenantSchema, type CreateTenantValues } from '@/lib/validations/tenant'
import { useCreateTenant } from '@/hooks/use-tenants'

const venueTypes = ['MOSQUE', 'HOSSEINIEH', 'HOTEL', 'GUESTHOUSE', 'MOWKEB', 'OTHER'] as const

const defaultValues: CreateTenantValues = {
  name: '',
  venueType: 'MOSQUE',
  city: '',
  adminFullName: '',
  adminUsername: '',
  adminPassword: '',
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function TenantFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const createMutation = useCreateTenant()

  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<CreateTenantValues>({
    resolver: zodResolver(createTenantSchema),
    defaultValues,
  })

  useEffect(() => {
    if (open) reset(defaultValues)
  }, [open, reset])

  async function onSubmit(values: CreateTenantValues) {
    await createMutation.mutateAsync(values)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>مستأجر جدید</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="tenant-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="name">نام مجموعه <span className="text-destructive">*</span></Label>
              <Input id="name" {...register('name')} placeholder="مثال: مسجد جامع" />
              <FieldError message={errors.name?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="venueType">نوع مجموعه <span className="text-destructive">*</span></Label>
              <Controller
                control={control}
                name="venueType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="venueType">
                      <SelectValue placeholder="انتخاب کنید" />
                    </SelectTrigger>
                    <SelectContent>
                      {venueTypes.map((type) => (
                        <SelectItem key={type} value={type}>{venueTypeLabels[type]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={errors.venueType?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="city">شهر</Label>
              <Input id="city" {...register('city')} placeholder="مثال: مشهد" />
              <FieldError message={errors.city?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adminFullName">نام مدیر مجموعه <span className="text-destructive">*</span></Label>
              <Input id="adminFullName" {...register('adminFullName')} placeholder="مثال: علی محمدی" />
              <FieldError message={errors.adminFullName?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adminUsername">نام کاربری مدیر <span className="text-destructive">*</span></Label>
              <Input id="adminUsername" {...register('adminUsername')} placeholder="مثال: admin.masjed" />
              <FieldError message={errors.adminUsername?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adminPassword">رمز عبور مدیر <span className="text-destructive">*</span></Label>
              <Input id="adminPassword" type="password" {...register('adminPassword')} placeholder="حداقل ۶ کاراکتر" />
              <FieldError message={errors.adminPassword?.message} />
            </div>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>انصراف</Button>
          <Button form="tenant-form" type="submit" variant="primary" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'در حال ذخیره...' : 'ثبت مستأجر'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
