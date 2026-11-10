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

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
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
  const [activityTypes, setActivityTypes] = useState<string[]>([])
  const [loadingTypes, setLoadingTypes] = useState(false)

  const [dateIso, setDateIso] = useState<string>('')
  const [hours, setHours] = useState('')
  const [activityType, setActivityType] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  // بارگذاری فهرست Activity Type ها هنگام باز شدن دیالوگ
  useEffect(() => {
    if (!open) return
    // reset فرم
    setDateIso(tehranDayIso())
    setHours('')
    setActivityType('')
    setDescription('')
    setErrors({})
    setServerError(null)

    // load types
    setLoadingTypes(true)
    fetch('/api/pm/timesheets?types=1')
      .then((r) => r.json())
      .then((data: { success: boolean; data?: { types: string[] } }) => {
        if (data.success && data.data?.types) {
          setActivityTypes(data.data.types)
          if (data.data.types.length > 0) setActivityType(data.data.types[0])
        }
      })
      .catch(() => {
        // فهرست خالی — کاربر می‌تواند تایپ کند
      })
      .finally(() => setLoadingTypes(false))
  }, [open])

  function validate(): boolean {
    const e: Record<string, string> = {}
    if (!dateIso) e['dateIso'] = 'تاریخ الزامی است'
    const h = parseFloat(hours)
    if (!hours.trim() || isNaN(h) || h <= 0 || h > 24) {
      e['hours'] = 'ساعت باید عددی بین ۰ و ۲۴ باشد'
    }
    if (!activityType.trim()) e['activityType'] = 'نوع فعالیت الزامی است'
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
          task: taskName || null,
          project: projectName || null,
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
              <div className="mt-1.5">
                {activityTypes.length > 0 ? (
                  <Select value={activityType} onValueChange={setActivityType} disabled={loadingTypes}>
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب نوع فعالیت" />
                    </SelectTrigger>
                    <SelectContent>
                      {activityTypes.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value)}
                    placeholder={loadingTypes ? 'در حال بارگذاری…' : 'نوع فعالیت'}
                    disabled={loadingTypes}
                    className="mt-0"
                  />
                )}
              </div>
              <FieldError message={errors['activityType']} />
            </div>

            {/* پروژه/تسک — فقط نمایش اگر پیش‌پر شده */}
            {(taskName || projectName) && (
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                {taskName && (
                  <div>
                    <span className="font-medium">تسک:</span> {taskName}
                  </div>
                )}
                {projectName && (
                  <div>
                    <span className="font-medium">پروژه:</span> {projectName}
                  </div>
                )}
              </div>
            )}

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
