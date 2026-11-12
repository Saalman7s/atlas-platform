// components/pm/log-hours-dialog.tsx — دیالوگ ثبت ساعت کار روی تسک/پروژه.
//
// الگوی کپی: apps/smart-org/app/dashboard/users/_components/user-form-dialog.tsx
// (همان Dialog + Label + Input + Select بدون react-hook-form).
//
// فهرست `Activity Type` را زنده از `GET /api/pm/timesheets?types=1` می‌خواند (کارت ۸).
// تاریخ: `JalaliDatePicker` ⇒ ISO تهران.
// ثبت: `POST /api/pm/timesheets` ⇒ insert + submit اتمیک سرور.
//
// ⚠️ این کامپوننت را کارت ۷ import نمی‌کند — از آن‌جا فقط لینک `?task=` می‌آید.
'use client'

import { useCallback, useState, useEffect } from 'react'
import {
  AsyncCombobox,
  type AsyncComboboxOption,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
  Button,
  Input,
  Label,
} from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/persian-date'
import { tehranDayIso } from '@atlas/persian-date'

export interface LogHoursDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** نام سند تسک در ERP — پیش‌پر می‌شود (اختیاری). */
  taskName?: string | null
  /** نام سند پروژه در ERP — پیش‌پر می‌شود (اختیاری). */
  projectName?: string | null
  /** پس از ثبت موفق فراخوانده می‌شود — صفحه‌ی والد می‌تواند داده را refresh کند. */
  onDone?: () => void
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-destructive">{message}</p>
}

export function LogHoursDialog({
  open,
  onOpenChange,
  taskName,
  projectName,
  onDone,
}: LogHoursDialogProps) {
  // وقتی دیالوگ بدون پروژه/تسک از قبل‌پر باز می‌شود (صفحه‌ی timesheets)،
  // کاربر باید پروژه و تسک را انتخاب کند.
  const needProjectPicker = !projectName && !taskName
  const [selectedProject, setSelectedProject] = useState('')
  const [selectedTask, setSelectedTask] = useState('')

  const [dateIso, setDateIso] = useState<string>('')
  const [hours, setHours] = useState('')
  const [activityType, setActivityType] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  // loadOptions callbacks — مستقل از state، فقط selectedProject برای task
  const loadActivityTypeOptions = useCallback(async (q: string): Promise<AsyncComboboxOption[]> => {
    const res = await fetch(`/api/pm/lookup?doctype=activity_type&q=${encodeURIComponent(q)}`)
    const json = (await res.json()) as { success: boolean; data?: { items: AsyncComboboxOption[] } }
    if (!json.success) return []
    return json.data?.items ?? []
  }, [])

  const loadProjectOptions = useCallback(async (q: string): Promise<AsyncComboboxOption[]> => {
    const res = await fetch(`/api/pm/lookup?doctype=project&q=${encodeURIComponent(q)}`)
    const json = (await res.json()) as { success: boolean; data?: { items: AsyncComboboxOption[] } }
    if (!json.success) return []
    return json.data?.items ?? []
  }, [])

  const loadTaskOptions = useCallback(async (q: string): Promise<AsyncComboboxOption[]> => {
    const proj = projectName || selectedProject
    if (!proj) return []
    const params = new URLSearchParams({ doctype: 'task', q, project: proj })
    const res = await fetch(`/api/pm/lookup?${params.toString()}`)
    const json = (await res.json()) as { success: boolean; data?: { items: AsyncComboboxOption[] } }
    if (!json.success) return []
    return json.data?.items ?? []
  }, [projectName, selectedProject])

  useEffect(() => {
    if (!open) return
    // reset فرم
    setDateIso(tehranDayIso())
    setHours('')
    setActivityType('')
    setSelectedProject('')
    setSelectedTask('')
    setDescription('')
    setErrors({})
    setServerError(null)
  }, [open])

  // پروژه و تسک نهایی — از prop یا از picker
  const effectiveProject = projectName || selectedProject || null
  const effectiveTask = taskName || selectedTask || null

  function validate(): boolean {
    const e: Record<string, string> = {}
    if (!dateIso) e['dateIso'] = 'تاریخ الزامی است'
    const h = parseFloat(hours)
    if (!hours.trim() || isNaN(h) || h <= 0 || h > 24) {
      e['hours'] = 'ساعت باید عددی بین ۰ و ۲۴ باشد'
    }
    if (!activityType.trim()) e['activityType'] = 'نوع فعالیت الزامی است'
    if (needProjectPicker && !effectiveProject) e['project'] = 'پروژه الزامی است'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    setServerError(null)
    try {
      const res = await fetch('/api/pm/timesheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activity_type: activityType,
          dateIso,
          hours: parseFloat(hours),
          task: effectiveTask,
          project: effectiveProject,
          description: description.trim() || null,
        }),
      })
      const json = (await res.json()) as { success: boolean; error?: string }
      if (!json.success) {
        setServerError(json.error ?? 'خطا در ثبت ساعت')
        return
      }
      onOpenChange(false)
      onDone?.()
    } catch {
      setServerError('خطای شبکه در ثبت ساعت')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>ثبت ساعت کار</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <DialogBody className="space-y-4">
            {/* تاریخ */}
            <div>
              <Label>تاریخ</Label>
              <div className="mt-1.5">
                <JalaliDatePicker
                  value={dateIso}
                  onChange={(v) => setDateIso(v ?? '')}
                  placeholder="انتخاب تاریخ"
                  error={!!errors['dateIso']}
                />
              </div>
              <FieldError message={errors['dateIso']} />
            </div>

            {/* ساعت */}
            <div>
              <Label htmlFor="log-hours-hours">ساعت (عدد اعشاری)</Label>
              <Input
                id="log-hours-hours"
                type="number"
                step="0.25"
                min="0.25"
                max="24"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                placeholder="مثلاً ۱٫۵"
                className="mt-1.5"
                dir="ltr"
              />
              <FieldError message={errors['hours']} />
            </div>

            {/* نوع فعالیت */}
            <div>
              <Label>نوع فعالیت</Label>
              <AsyncCombobox
                value={activityType}
                onChange={setActivityType}
                loadOptions={loadActivityTypeOptions}
                placeholder="انتخاب نوع فعالیت…"
                searchPlaceholder="جستجوی نوع فعالیت…"
                emptyText="نوع فعالیتی پیدا نشد"
                className="mt-1.5"
              />
              <FieldError message={errors['activityType']} />
            </div>

            {/* پروژه — picker اگر پیش‌پر نشده، نمایش فقط اگر پیش‌پر */}
            {needProjectPicker ? (
              <div>
                <Label>پروژه (اختیاری)</Label>
                <AsyncCombobox
                  value={selectedProject}
                  onChange={(v) => { setSelectedProject(v); setSelectedTask('') }}
                  loadOptions={loadProjectOptions}
                  placeholder="انتخاب پروژه…"
                  searchPlaceholder="جستجوی پروژه…"
                  emptyText="پروژه‌ای پیدا نشد"
                  allowClear
                  className="mt-1.5"
                />
                <FieldError message={errors['project']} />
              </div>
            ) : projectName ? (
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                <span className="font-medium">پروژه:</span> {projectName}
              </div>
            ) : null}

            {/* تسک — picker اگر پیش‌پر نشده و پروژه انتخاب شده، نمایش فقط اگر پیش‌پر */}
            {needProjectPicker && selectedProject ? (
              <div>
                <Label>تسک (اختیاری)</Label>
                <AsyncCombobox
                  value={selectedTask}
                  onChange={setSelectedTask}
                  loadOptions={loadTaskOptions}
                  placeholder="انتخاب تسک…"
                  searchPlaceholder="جستجوی تسک…"
                  emptyText="تسکی در این پروژه پیدا نشد"
                  allowClear
                  className="mt-1.5"
                />
              </div>
            ) : taskName ? (
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                <span className="font-medium">تسک:</span> {taskName}
              </div>
            ) : null}

            {/* توضیح */}
            <div>
              <Label htmlFor="log-hours-desc">توضیح (اختیاری)</Label>
              <Input
                id="log-hours-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="خلاصه‌ای از کار انجام‌شده"
                className="mt-1.5"
              />
            </div>

            {/* خطای سرور */}
            {serverError && (
              <p className="text-sm font-medium text-destructive">{serverError}</p>
            )}
          </DialogBody>
          <DialogFooter className="flex-row justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              انصراف
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'در حال ثبت…' : 'ثبت ساعت'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
