// Source: apps/smart-org/app/dashboard/projects/_components/new-project-sheet.tsx
// (کارت ۶ — که خودش از vendor/metronic/metronic-tailwind-react-concepts/
// app/crm/companies/new-company-sheet.tsx آمده)، و برای فیلدهای تسک
// vendor/.../app/crm/tasks/new-task-sheet.tsx.
//
// drift ها از مترونیک: `@/components/ui/*` ⇒ `@atlas/ui`؛ react-hook-form + zod
// حذف (در این اپ نصب نیست — الگوی state + `validate()` ی خانه)؛ فیلدهای mock ی
// CRM (برچسب رنگی، فایل پیوست، تکرار) حذف و تنها فیلدهای واقعی ی `Task` مانده؛
// `Calendar` ی میلادی ⇒ `JalaliDatePicker`؛ یک Sheet برای ساخت **و** ویرایش
// (مترونیک دو فایل جدا دارد و هر دو یک فرم‌اند).
//
// سه فیلد قالب هفتگی (مهلت، عدد هدف، خروجی) در فرم برجسته‌اند ولی **مانع ذخیره
// نیستند** — ERPNext الزامشان نمی‌کند و قاعده‌ی سعید «بی این سه، پیش‌نویس» است.
// تشخیص پیش‌نویس با `isDraftTask` ی کارت ۶ است، نه شرط دست‌ساز این فایل.
'use client'

import { useCallback, useEffect, useState } from 'react'
import { DictationButton } from '@atlas/voice/client'
import { JalaliDatePicker } from '@atlas/persian-date'
import { toast } from 'sonner'
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  AsyncCombobox,
  type AsyncComboboxOption,
  Badge,
  Button,
  Input,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Textarea,
} from '@atlas/ui'
import { isDraftTask, type ErpTaskPriority, type ErpTaskRow } from '@/lib/pm/types'
import { useCreateTask, useUpdateTask, type TaskFormValues } from '../_hooks'
import {
  DEFAULT_PRIORITY,
  DEFAULT_UNIT,
  DRAFT_HINT,
  ORG_UNIT_LABELS,
  PRIORITY_OPTIONS,
  TASK_PRIORITY_LABELS,
} from '../_strings'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  /** `null` ⇒ ساخت؛ ردیف ⇒ ویرایش همان تسک. */
  task: ErpTaskRow | null
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-destructive">{message}</p>
}

const UNIT_VALUES = Object.keys(ORG_UNIT_LABELS)

export function TaskSheet({ open, onOpenChange, projectId, task }: Props) {
  const createMutation = useCreateTask(projectId)
  const updateMutation = useUpdateTask()
  const isEdit = task !== null
  const pending = createMutation.isPending || updateMutation.isPending

  const [subject, setSubject] = useState('')
  const [priority, setPriority] = useState<ErpTaskPriority>(DEFAULT_PRIORITY)
  const [unit, setUnit] = useState(DEFAULT_UNIT)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [targetValue, setTargetValue] = useState('')
  const [expectedOutput, setExpectedOutput] = useState('')
  const [sessionCode, setSessionCode] = useState('')
  const [expectedTime, setExpectedTime] = useState('')
  const [parentTask, setParentTask] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const loadParentTaskOptions = useCallback(async (q: string): Promise<AsyncComboboxOption[]> => {
    const params = new URLSearchParams({ doctype: 'task', q, project: projectId })
    const res = await fetch(`/api/pm/lookup?${params.toString()}`)
    const json = (await res.json()) as { success: boolean; data?: { items: AsyncComboboxOption[] } }
    if (!json.success) return []
    return json.data?.items ?? []
  }, [projectId])

  // باز شدن Sheet فرم را از ردیف پر می‌کند (ویرایش) یا به پیش‌فرض‌های **صریح**
  // می‌برد (ساخت) — پیش‌فرض سرور در فرم دیده می‌شود، نه پنهان بماند.
  useEffect(() => {
    if (!open) return
    setSubject(task?.subject ?? '')
    setPriority(task?.priority ?? DEFAULT_PRIORITY)
    setUnit(task?.atlas_unit ?? DEFAULT_UNIT)
    setStartDate(task?.exp_start_date ?? '')
    setEndDate(task?.exp_end_date ?? '')
    setTargetValue(task?.atlas_target_value ?? '')
    setExpectedOutput(task?.atlas_expected_output ?? '')
    setSessionCode(task?.atlas_session_code ?? '')
    setExpectedTime(task?.expected_time ? String(task.expected_time) : '')
    setParentTask(task?.parent_task ?? '')
    setErrors({})
  }, [open, task])

  const willBeDraft = isDraftTask({
    exp_end_date: endDate || null,
    atlas_target_value: targetValue || null,
    atlas_expected_output: expectedOutput || null,
  })

  function validate(): boolean {
    const errs: Record<string, string> = {}
    if (subject.trim().length < 2) errs.subject = 'موضوع تسک الزامی است (حداقل ۲ نویسه)'
    if (startDate && endDate && endDate < startDate) errs.endDate = 'مهلت نمی‌تواند پیش از تاریخ شروع باشد'
    if (expectedTime.trim()) {
      const n = Number(expectedTime)
      if (!Number.isFinite(n) || n < 0 || n > 1000) errs.expectedTime = 'ساعت برآورد باید عددی بین ۰ و ۱۰۰۰ باشد'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  function values(): TaskFormValues {
    return {
      subject: subject.trim(),
      priority,
      exp_start_date: startDate || null,
      exp_end_date: endDate || null,
      expected_time: expectedTime.trim() ? Number(expectedTime) : null,
      parent_task: parentTask.trim() || null,
      atlas_target_value: targetValue.trim() || null,
      atlas_expected_output: expectedOutput.trim() || null,
      atlas_session_code: sessionCode.trim() || null,
      atlas_unit: unit || null,
    }
  }

  async function handleSubmit() {
    if (!validate()) return
    try {
      if (task) await updateMutation.mutateAsync({ name: task.name, values: values() })
      else await createMutation.mutateAsync(values())
      onOpenChange(false)
    } catch {
      // پیام خطا را hook با toast نشان داده است.
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            {isEdit ? 'ویرایش تسک' : 'تسک تازه'}
            {willBeDraft ? <Badge variant="warning">پیش‌نویس</Badge> : null}
          </SheetTitle>
        </SheetHeader>

        <SheetBody className="space-y-5">
          <div>
            <Label htmlFor="pm-task-subject">موضوع</Label>
            <Input
              id="pm-task-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثال: آماده‌سازی گزارش هفتگی واحد فنی"
              className="mt-1.5"
            />
            <FieldError message={errors.subject} />
          </div>

          {/* ───── سه فیلد قالب هفتگی: مهلت، عدد هدف، خروجی مشخص ───── */}
          <div className="space-y-5 rounded-lg border border-input bg-muted/30 p-4">
            <div className="flex items-start gap-2">
              <KeenIcon icon="information-2" className="mt-0.5 text-base text-muted-foreground" />
              <p className="text-xs text-muted-foreground">{DRAFT_HINT}</p>
            </div>

            <div>
              <Label>مهلت</Label>
              <div className="mt-1.5">
                <JalaliDatePicker
                  value={endDate}
                  onChange={setEndDate}
                  placeholder="انتخاب مهلت"
                  minDate={startDate || undefined}
                  error={!!errors.endDate}
                />
              </div>
              <FieldError message={errors.endDate} />
            </div>

            <div>
              <Label htmlFor="pm-task-target">عدد هدف</Label>
              <Input
                id="pm-task-target"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="مثال: ۳ گزارش، ۱۰ تماس، ۲ سرور"
                className="mt-1.5"
              />
            </div>

            <div>
              <Label htmlFor="pm-task-output">خروجی مشخص</Label>
              <div className="mt-1.5 flex items-start gap-2">
                <Textarea
                  id="pm-task-output"
                  value={expectedOutput}
                  onChange={(e) => setExpectedOutput(e.target.value)}
                  placeholder="چه چیز قابل‌تحویلی در پایان این تسک وجود دارد؟"
                  rows={3}
                  className="grow"
                />
                <DictationButton
                  onText={(text) =>
                    setExpectedOutput((prev) => (prev.trim() ? prev.trimEnd() + ' ' + text : text))
                  }
                  onError={(message) => toast.error(message)}
                  transcribeUrl="/api/voice/transcribe"
                />
              </div>
            </div>

            {willBeDraft ? (
              <Alert variant="warning" appearance="light">
                <AlertIcon>
                  <KeenIcon icon="information-2" />
                </AlertIcon>
                <AlertTitle>این تسک «پیش‌نویس» ذخیره می‌شود</AlertTitle>
                <AlertDescription>
                  ذخیره‌شدنش مانعی ندارد، ولی تا پر شدن این سه فیلد در گزارش هفتگی شمرده نمی‌شود.
                </AlertDescription>
              </Alert>
            ) : null}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="pm-task-priority">اولویت</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as ErpTaskPriority)}>
                <SelectTrigger id="pm-task-priority" className="mt-1.5">
                  <SelectValue placeholder="انتخاب کنید" />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_OPTIONS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {TASK_PRIORITY_LABELS[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="pm-task-unit">واحد سازمانی</Label>
              <Select value={unit} onValueChange={setUnit}>
                <SelectTrigger id="pm-task-unit" className="mt-1.5">
                  <SelectValue placeholder="انتخاب کنید" />
                </SelectTrigger>
                <SelectContent>
                  {UNIT_VALUES.map((u) => (
                    <SelectItem key={u} value={u}>
                      {ORG_UNIT_LABELS[u] ?? u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>تاریخ شروع (اختیاری)</Label>
              <div className="mt-1.5">
                <JalaliDatePicker value={startDate} onChange={setStartDate} placeholder="انتخاب تاریخ شروع" />
              </div>
            </div>

            <div>
              <Label htmlFor="pm-task-hours">ساعت برآورد (اختیاری)</Label>
              <Input
                id="pm-task-hours"
                value={expectedTime}
                onChange={(e) => setExpectedTime(e.target.value)}
                inputMode="decimal"
                dir="ltr"
                placeholder="8"
                className="mt-1.5"
              />
              <FieldError message={errors.expectedTime} />
            </div>

            <div>
              <Label htmlFor="pm-task-session">کد نوبت (اختیاری)</Label>
              <Input
                id="pm-task-session"
                value={sessionCode}
                onChange={(e) => setSessionCode(e.target.value)}
                dir="ltr"
                placeholder="SMO-M42"
                className="mt-1.5"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                پیوند به کارتابل و دفتر نوبت‌ها؛ جایگزین آن‌ها نیست.
              </p>
            </div>

            <div>
              <Label>تسک والد (اختیاری)</Label>
              <AsyncCombobox
                value={parentTask}
                onChange={setParentTask}
                loadOptions={loadParentTaskOptions}
                placeholder="انتخاب تسک والد…"
                searchPlaceholder="جستجو در تسک‌های این پروژه…"
                emptyText="تسکی پیدا نشد"
                allowClear
                className="mt-1.5"
              />
            </div>
          </div>
        </SheetBody>

        <SheetFooter className="flex-row justify-end gap-2.5">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            انصراف
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={pending}>
            {pending ? 'در حال ثبت…' : isEdit ? 'ذخیره' : 'ساخت تسک'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
