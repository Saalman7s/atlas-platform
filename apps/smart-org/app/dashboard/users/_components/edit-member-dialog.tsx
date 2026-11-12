// ویرایش نقش / عنوان شغلی / کد پرسنلی یک عضو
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
import { Checkbox } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { useEditMember } from '../_hooks'
import { useCurrentUser } from '@/hooks/use-current-user'
import type { MemberRow } from '../_hooks'
import {
  ROLE_LABELS,
  ASSIGNABLE_ROLES_OWNER,
  ASSIGNABLE_ROLES_ADMIN,
} from '../_strings'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  member: MemberRow | null
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function EditMemberDialog({ open, onOpenChange, member }: Props) {
  const editMutation = useEditMember()
  const { user: viewer } = useCurrentUser()

  const assignableRoles =
    viewer?.role === 'OWNER' ? ASSIGNABLE_ROLES_OWNER : ASSIGNABLE_ROLES_ADMIN

  const [role, setRole] = useState<string>('')
  const [jobTitle, setJobTitle] = useState('')
  const [staffCode, setStaffCode] = useState('')
  const [pmManager, setPmManager] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // فقط OWNER/ADMIN این دیالوگ را می‌بینند (گیت در page.tsx) — تیک همیشه برای
  // هر دو قابل ویرایش است، سمت سرور هم همان گیت را دوباره می‌سنجد.
  const canEditPmManager = viewer?.role === 'OWNER' || viewer?.role === 'ADMIN'

  useEffect(() => {
    if (open && member) {
      setRole(member.role)
      setJobTitle(member.jobTitle ?? '')
      setStaffCode(member.staffCode ?? '')
      setPmManager(member.pmManager)
      setErrors({})
    }
  }, [open, member])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!member) return
    const errs: Record<string, string> = {}
    if (!role) errs.role = 'نقش الزامی است'
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    await editMutation.mutateAsync({
      id: member.id,
      role,
      jobTitle: jobTitle || null,
      staffCode: staffCode || null,
      ...(pmManager !== member.pmManager ? { pmManager } : {}),
    })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ویرایش اطلاعات {member?.user.fullName}</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="edit-member-form" onSubmit={onSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="edit-role">نقش <span className="text-destructive">*</span></Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger id="edit-role">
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
              <Label htmlFor="edit-jobTitle">عنوان شغلی</Label>
              <Input
                id="edit-jobTitle"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="مثال: کارشناس پشتیبانی"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-staffCode">کد پرسنلی</Label>
              <Input
                id="edit-staffCode"
                dir="ltr"
                value={staffCode}
                onChange={(e) => setStaffCode(e.target.value)}
                placeholder="مثال: EMP-001"
              />
            </div>
            {canEditPmManager && (
              <div className="flex items-start gap-2">
                <Checkbox
                  id="edit-pmManager"
                  checked={pmManager}
                  onCheckedChange={(v) => setPmManager(v === true)}
                />
                <Label htmlFor="edit-pmManager" dir="auto" className="font-normal leading-5">
                  مدیریت پروژه‌ها (ساخت پروژه، تسک و واگذاری)
                </Label>
              </div>
            )}
          </form>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={editMutation.isPending}
          >
            انصراف
          </Button>
          <Button
            form="edit-member-form"
            type="submit"
            variant="primary"
            disabled={editMutation.isPending}
          >
            {editMutation.isPending ? 'در حال ذخیره...' : 'ذخیره'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
