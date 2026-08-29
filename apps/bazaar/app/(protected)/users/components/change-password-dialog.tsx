'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter } from '@atlas/ui'
import { Button, Input, Label } from '@atlas/ui'
import type { UserRow } from '../types'
import { useResetPassword } from '../hooks/use-users'

const schema = z.object({ password: z.string().min(6, 'رمز حداقل ۶ کاراکتر') })
type FormValues = z.infer<typeof schema>

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  user: UserRow | null
}

export function ChangePasswordDialog({ open, onOpenChange, user }: Props) {
  const mutation = useResetPassword()
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: '' },
  })

  useEffect(() => {
    if (open) reset({ password: '' })
  }, [open, reset])

  async function onSubmit(values: FormValues) {
    if (!user) return
    await mutation.mutateAsync({ id: user.id, password: values.password })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>بازنشانی رمز — {user?.name}</DialogTitle></DialogHeader>
        <DialogBody>
          <form id="change-pw-form" onSubmit={handleSubmit(onSubmit)} className="space-y-1.5">
            <Label htmlFor="new-pw">رمز جدید <span className="text-destructive">*</span></Label>
            <Input id="new-pw" type="password" {...register('password')} placeholder="حداقل ۶ کاراکتر" />
            {errors.password && <p className="text-destructive text-xs mt-1">{errors.password.message}</p>}
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>انصراف</Button>
          <Button form="change-pw-form" type="submit" variant="primary" disabled={mutation.isPending}>
            {mutation.isPending ? 'در حال ذخیره...' : 'ذخیره رمز'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
