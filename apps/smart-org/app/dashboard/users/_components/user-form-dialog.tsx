// Source: apps/mizban/app/dashboard/users/_components/user-form-dialog.tsx (الگو)
// فرم ایجاد کاربر — mobile به‌جای username، بدون react-hook-form (نصب نشده)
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { useCreateMember } from '../_hooks'
import { useCurrentUser } from '@/hooks/use-current-user'
import {
  ROLE_LABELS,
  ASSIGNABLE_ROLES_OWNER,
  ASSIGNABLE_ROLES_ADMIN,
} from '../_strings'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function UserFormDialog({ open, onOpenChange }: Props) {
  const createMutation = useCreateMember()
  const { user: viewer } = useCurrentUser()

  const assignableRoles =
    viewer?.role === 'OWNER' ? ASSIGNABLE_ROLES_OWNER : ASSIGNABLE_ROLES_ADMIN

  const [mobile, setMobile] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<string>(assignableRoles[assignableRoles.length - 1])
  const [jobTitle, setJobTitle] = useState('')
  const [staffCode, setStaffCode] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open) {
      setMobile('')
      setFullName('')
      setPassword('')
      setRole(assignableRoles[assignableRoles.length - 1])
      setJobTitle('')
      setStaffCode('')
      setErrors({})
    }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  function validate(): boolean {
    const errs: Record<string, string> = {}
    if (!/^09[0-9]{9}$/.test(mobile)) errs.mobile = 'شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷)'
    if (fullName.trim().length < 2) errs.fullName = 'نام و نام‌خانوادگی الزامی است'
    if (password.length < 6) errs.password = 'رمز عبور باید حداقل ۶ کاراکتر باشد'
    if (!role) errs.role = 'نقش الزامی است'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    await createMutation.mutateAsync({
      mobile,
      fullName,
      password,
      role,
      jobTitle: jobTitle || undefined,
      staffCode: staffCode || undefined,
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>کاربر جدید</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="user-form" onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="mobile">موبایل <span className="text-destructive">*</span></Label>
              <Input
                id="mobile"
                type="tel"
                dir="ltr"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="09121234567"
              />
              <FieldError message={errors.mobile} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fullName">نام و نام‌خانوادگی <span className="text-destructive">*</span></Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="مثال: علی محمدی"
              />
              <FieldError message={errors.fullName} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">رمز عبور <span className="text-destructive">*</span></Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="حداقل ۶ کاراکتر"
              />
              <FieldError message={errors.password} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role">نقش <span className="text-destructive">*</span></Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger id="role">
                  <SelectValue placeholder="انتخاب کنید" />
                </SelectTrigger>
                <SelectContent>
                  {assignableRoles.map((r) => (
                    <SelectItem key={r} value={r}>{ROLE_LABELS[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors.role} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="jobTitle">عنوان شغلی</Label>
              <Input
                id="jobTitle"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="مثال: کارشناس پشتیبانی"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staffCode">کد پرسنلی</Label>
              <Input
                id="staffCode"
                dir="ltr"
                value={staffCode}
                onChange={(e) => setStaffCode(e.target.value)}
                placeholder="مثال: EMP-001"
              />
            </div>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={createMutation.isPending}
          >
            انصراف
          </Button>
          <Button
            form="user-form"
            type="submit"
            variant="primary"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? 'در حال ذخیره...' : 'ثبت کاربر'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
