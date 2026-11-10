// واگذاری تسک — الگوی درون‌مخزنی: apps/smart-org/app/dashboard/users/_components/
// edit-member-dialog.tsx (Dialog + Select + state، بی react-hook-form).
//
// چرا Dialog و نه منوی کشویی ی ساده: واگذاری دو کار است (افزودن و برداشتن) و
// مسئول‌های فعلی باید هم‌زمان دیده شوند.
//
// فهرست مقصدها از `/api/pm/tasks?assignees=1` می‌آید که روی `ErpUserLink` های
// فعال همین محیط کاری است، **نه** `GET /api/resource/User` (کارت ۷ §وضع زنده):
// کاربر سیستمی ی ERPNext و کاربر محیط کاری دیگر نباید مقصد واگذاری باشند.
'use client'

import { useMemo, useState } from 'react'
import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  KeenIcon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@atlas/ui'
import { parseAssign, type ErpTaskRow } from '@/lib/pm/types'
import { useAssignTask, useAssignableUsers, useUnassignTask } from '../_hooks'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: ErpTaskRow | null
}

export function AssignDialog({ open, onOpenChange, task }: Props) {
  const { data, isLoading, error } = useAssignableUsers(open)
  const assignMutation = useAssignTask()
  const unassignMutation = useUnassignTask()
  const [selected, setSelected] = useState('')

  const users = data?.data?.items ?? []
  const current = useMemo(() => parseAssign(task?._assign), [task?._assign])
  const pending = assignMutation.isPending || unassignMutation.isPending

  // کسی که از قبل مسئول است دوباره در فهرست انتخاب نیاید.
  const candidates = users.filter((u) => !current.includes(u.erpUser))

  function labelOf(erpUser: string): string {
    const found = users.find((u) => u.erpUser === erpUser)
    if (!found) return erpUser
    return found.jobTitle ? `${found.fullName} — ${found.jobTitle}` : found.fullName
  }

  async function handleAssign() {
    if (!task || !selected) return
    try {
      await assignMutation.mutateAsync({ name: task.name, erpUser: selected })
      setSelected('')
    } catch {
      // toast در hook
    }
  }

  async function handleUnassign(erpUser: string) {
    if (!task) return
    try {
      await unassignMutation.mutateAsync({ name: task.name, erpUser })
    } catch {
      // toast در hook
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>واگذاری تسک</DialogTitle>
          <DialogDescription>{task?.subject ?? ''}</DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">مسئول‌های فعلی</p>
            {current.length === 0 ? (
              <p className="text-sm text-muted-foreground">هنوز به کسی واگذار نشده است.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {current.map((erpUser) => (
                  <Badge key={erpUser} variant="secondary" className="gap-1.5 ps-2.5">
                    <span>{labelOf(erpUser)}</span>
                    <button
                      type="button"
                      aria-label={`برداشتن ${labelOf(erpUser)}`}
                      disabled={pending}
                      onClick={() => handleUnassign(erpUser)}
                      className="text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
                    >
                      <KeenIcon icon="cross" className="text-xs" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">واگذاری به</p>
            {isLoading ? (
              <Skeleton className="h-9 w-full" />
            ) : error ? (
              <p className="text-sm text-destructive">{error.message}</p>
            ) : candidates.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                کاربر دیگری با دسترسی مدیریت پروژه در این محیط کاری نیست.
              </p>
            ) : (
              <Select value={selected} onValueChange={setSelected}>
                <SelectTrigger>
                  <SelectValue placeholder="انتخاب کاربر" />
                </SelectTrigger>
                <SelectContent>
                  {candidates.map((u) => (
                    <SelectItem key={u.erpUser} value={u.erpUser}>
                      {u.jobTitle ? `${u.fullName} — ${u.jobTitle}` : u.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <p className="text-[11px] text-muted-foreground">
              واگذاری در ERPNext یک «کار من» (ToDo) برای آن نفر می‌سازد.
            </p>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            بستن
          </Button>
          <Button variant="primary" onClick={handleAssign} disabled={pending || !selected}>
            {assignMutation.isPending ? 'در حال واگذاری…' : 'واگذاری'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
