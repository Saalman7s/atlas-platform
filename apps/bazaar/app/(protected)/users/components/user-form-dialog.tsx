'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button, Input, Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { ROLE_LABELS, ASSIGNABLE_ROLES } from '../types'
import { useCreateUser } from '../hooks/use-users'

const schema = z.object({
  name: z.string().trim().min(2, 'نام حداقل ۲ کاراکتر'),
  email: z.string().email('ایمیل نامعتبر'),
  phone: z.string().regex(/^09\d{9}$/, 'شماره موبایل ۱۱ رقم').or(z.literal('')),
  password: z.string().min(6, 'رمز حداقل ۶ کاراکتر'),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'OPERATOR']),
})
type FormValues = z.infer<typeof schema>

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function UserFormDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const createMutation = useCreateUser()
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', password: '', role: 'OPERATOR' },
  })

  useEffect(() => {
    if (open) reset({ name: '', email: '', phone: '', password: '', role: 'OPERATOR' })
  }, [open, reset])

  async function onSubmit(values: FormValues) {
    await createMutation.mutateAsync({ ...values, phone: values.phone || undefined })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>کاربر جدید</DialogTitle></DialogHeader>
        <DialogBody>
          <form id="new-user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">نام <span className="text-destructive">*</span></Label>
              <Input id="name" {...register('name')} placeholder="مثال: علی محمدی" />
              <FieldError message={errors.name?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">شماره موبایل</Label>
              <Input id="phone" dir="ltr" className="text-left" placeholder="09xxxxxxxxx" maxLength={11} {...register('phone')} />
              <p className="text-xs text-muted-foreground">برای ورود استفاده می‌شود — اختیاری اگر ایمیل دارد</p>
              <FieldError message={errors.phone?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="email">ایمیل <span className="text-destructive">*</span></Label>
              <Input id="email" type="email" dir="ltr" className="text-left" {...register('email')} />
              <FieldError message={errors.email?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">رمز عبور <span className="text-destructive">*</span></Label>
              <Input id="password" type="password" {...register('password')} placeholder="حداقل ۶ کاراکتر" />
              <FieldError message={errors.password?.message} />
            </div>
            <div className="space-y-1.5">
              <Label>نقش <span className="text-destructive">*</span></Label>
              <Controller control={control} name="role" render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ASSIGNABLE_ROLES.map((r) => (
                      <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )} />
              <FieldError message={errors.role?.message} />
            </div>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>انصراف</Button>
          <Button form="new-user-form" type="submit" variant="primary" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'در حال ذخیره...' : 'ثبت کاربر'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
