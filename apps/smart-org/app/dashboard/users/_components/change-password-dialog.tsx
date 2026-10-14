// Source: apps/mizban/app/dashboard/users/_components/change-password-dialog.tsx (الگو)
'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { useResetPassword } from '../_hooks'
import type { MemberRow } from '../_hooks'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: MemberRow | null
}

export function ChangePasswordDialog({ open, onOpenChange, member }: Props) {
  const resetMutation = useResetPassword()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setPassword('')
      setError('')
    }
  }, [open])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 6) {
      setError('رمز عبور باید حداقل ۶ کاراکتر باشد')
      return
    }
    if (!member) return
    await resetMutation.mutateAsync({ id: member.id, password })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تغییر رمز عبور {member?.user.fullName}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="change-password-form" onSubmit={onSubmit} className="space-y-1.5">
            <Label htmlFor="new-password">رمز عبور جدید <span className="text-destructive">*</span></Label>
            <Input
              id="new-password"
              type="password"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError('') }}
              placeholder="حداقل ۶ کاراکتر"
            />
            <FieldError message={error} />
          </form>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={resetMutation.isPending}
          >
            انصراف
          </Button>
          <Button
            form="change-password-form"
            type="submit"
            variant="primary"
            disabled={resetMutation.isPending}
          >
            {resetMutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
