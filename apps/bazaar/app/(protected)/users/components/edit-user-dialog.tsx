'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button, Input, Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { ROLE_LABELS, ASSIGNABLE_ROLES, type UserRow } from '../types'
import { usePatchUser } from '../hooks/use-users'

const schema = z.object({
  name: z.string().trim().min(2, 'نام حداقل ۲ کاراکتر'),
  phone: z.string().regex(/^09\d{9}$/, 'شماره موبایل ۱۱ رقم').or(z.literal('')),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'OPERATOR']),
})
type FormValues = z.infer<typeof schema>

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  user: UserRow | null
}

export function EditUserDialog({ open, onOpenChange, user }: Props) {
  const patchMutation = usePatchUser()
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '', role: 'OPERATOR' },
  })

  useEffect(() => {
    if (open && user) reset({ name: user.name, phone: user.phone ?? '', role: user.role })
  }, [open, user, reset])

  async function onSubmit(values: FormValues) {
    if (!user) return
    await patchMutation.mutateAsync({ id: user.id, ...values, phone: values.phone || null })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>ویرایش کاربر</DialogTitle></DialogHeader>
        <DialogBody>
          <form id="edit-user-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">نام <span className="text-destructive">*</span></Label>
              <Input id="edit-name" {...register('name')} />
              <FieldError message={errors.name?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-phone">شماره موبایل</Label>
              <Input id="edit-phone" dir="ltr" className="text-left" maxLength={11} {...register('phone')} />
              <FieldError message={errors.phone?.message} />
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
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={patchMutation.isPending}>انصراف</Button>
          <Button form="edit-user-form" type="submit" variant="primary" disabled={patchMutation.isPending}>
            {patchMutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
