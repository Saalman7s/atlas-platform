// Source: apps/bazaar/app/(protected)/users/components/user-form-dialog.tsx (همان الگو)
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button, Input, Label } from '@atlas/ui'
import { useCreateOrganization } from '../hooks/use-organizations'

const schema = z.object({
  name: z.string().trim().min(2, 'نام سازمان حداقل ۲ کاراکتر'),
  adminName: z.string().trim().min(2, 'نام مدیر حداقل ۲ کاراکتر'),
  adminEmail: z.string().email('ایمیل نامعتبر'),
  adminPassword: z.string().min(6, 'رمز حداقل ۶ کاراکتر'),
})
type FormValues = z.infer<typeof schema>

const DEFAULTS: FormValues = { name: '', adminName: '', adminEmail: '', adminPassword: '' }

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function OrganizationFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const createMutation = useCreateOrganization()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULTS,
  })

  useEffect(() => {
    if (open) reset(DEFAULTS)
  }, [open, reset])

  async function onSubmit(values: FormValues) {
    await createMutation.mutateAsync(values)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>سازمان جدید</DialogTitle></DialogHeader>
        <DialogBody>
          <form id="new-org-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">نام سازمان <span className="text-destructive">*</span></Label>
              <Input id="name" {...register('name')} placeholder="مثال: لوازم‌التحریر نمونه" />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="border-t border-border pt-3 mt-1">
              <p className="text-xs text-muted-foreground mb-3">
                این کاربر به‌عنوان مدیر (ADMIN) همین سازمان ساخته می‌شود — فقط دادهٔ همین
                سازمان را می‌بیند.
              </p>
              <div className="space-y-1.5">
                <Label htmlFor="adminName">نام مدیر <span className="text-destructive">*</span></Label>
                <Input id="adminName" {...register('adminName')} placeholder="مثال: علی محمدی" />
                <FieldError message={errors.adminName?.message} />
              </div>
              <div className="space-y-1.5 mt-3">
                <Label htmlFor="adminEmail">ایمیل مدیر <span className="text-destructive">*</span></Label>
                <Input id="adminEmail" type="email" dir="ltr" className="text-left" {...register('adminEmail')} />
                <FieldError message={errors.adminEmail?.message} />
              </div>
              <div className="space-y-1.5 mt-3">
                <Label htmlFor="adminPassword">رمز عبور مدیر <span className="text-destructive">*</span></Label>
                <Input id="adminPassword" type="password" {...register('adminPassword')} placeholder="حداقل ۶ کاراکتر" />
                <FieldError message={errors.adminPassword?.message} />
              </div>
            </div>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>انصراف</Button>
          <Button form="new-org-form" type="submit" variant="primary" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'در حال ذخیره...' : 'ثبت سازمان'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
