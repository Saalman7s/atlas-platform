// Source: apps/mizban/app/dashboard/users/_components/edit-access-dialog.tsx (الگوی فرم Dialog)
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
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
import { updateUserPasswordSchema, type UpdateUserPasswordValues } from '@/lib/validations/user'
import { useUpdateUserPassword } from '@/hooks/use-users'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

interface ChangePasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: { id: string; fullName: string } | null
}

export function ChangePasswordDialog({ open, onOpenChange, user }: ChangePasswordDialogProps) {
  const updateMutation = useUpdateUserPassword()

  const { register, handleSubmit, reset, formState: { errors } } = useForm<UpdateUserPasswordValues>({
    resolver: zodResolver(updateUserPasswordSchema),
    defaultValues: { password: '' },
  })

  useEffect(() => {
    if (open) reset({ password: '' })
  }, [open, reset])

  async function onSubmit(values: UpdateUserPasswordValues) {
    if (!user) return
    await updateMutation.mutateAsync({ id: user.id, ...values })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تغییر کلمه عبور {user?.fullName}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="change-password-form" onSubmit={handleSubmit(onSubmit)} className="space-y-1.5">
            <Label htmlFor="new-password">کلمه عبور جدید <span className="text-destructive">*</span></Label>
            <Input id="new-password" type="password" {...register('password')} placeholder="حداقل ۶ کاراکتر" />
            <FieldError message={errors.password?.message} />
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={updateMutation.isPending}>انصراف</Button>
          <Button form="change-password-form" type="submit" variant="primary" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
