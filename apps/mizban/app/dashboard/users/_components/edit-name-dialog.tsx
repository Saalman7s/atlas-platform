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
import { updateUserNameSchema, type UpdateUserNameValues } from '@/lib/validations/user'
import { useUpdateUserName } from '@/hooks/use-users'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

interface EditNameDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: { id: string; fullName: string } | null
}

export function EditNameDialog({ open, onOpenChange, user }: EditNameDialogProps) {
  const updateMutation = useUpdateUserName()

  const { register, handleSubmit, reset, formState: { errors } } = useForm<UpdateUserNameValues>({
    resolver: zodResolver(updateUserNameSchema),
    defaultValues: { fullName: '' },
  })

  useEffect(() => {
    if (open && user) reset({ fullName: user.fullName })
  }, [open, user, reset])

  async function onSubmit(values: UpdateUserNameValues) {
    if (!user) return
    await updateMutation.mutateAsync({ id: user.id, ...values })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ویرایش نام کاربر</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="edit-name-form" onSubmit={handleSubmit(onSubmit)} className="space-y-1.5">
            <Label htmlFor="edit-fullName">نام و نام‌خانوادگی <span className="text-destructive">*</span></Label>
            <Input id="edit-fullName" {...register('fullName')} />
            <FieldError message={errors.fullName?.message} />
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={updateMutation.isPending}>انصراف</Button>
          <Button form="edit-name-form" type="submit" variant="primary" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
