// Source: vendor/metronic/metronic-tailwind-react-concepts/app/crm/companies/
// new-company-sheet.tsx (شکل Sheet: Header/Body/Footer + دکمه‌ی ثبت در footer).
//
// drift ها: `@/components/ui/*` ⇒ `@atlas/ui`؛ react-hook-form + zod حذف (در این
// اپ نصب نیست — همان الگوی `users/_components/user-form-dialog.tsx` با state و
// `validate()`)؛ فیلدهای mock ی CRM (ARR، دسته‌بندی، قوت ارتباط) حذف و تنها
// فیلدهای واقعی ی `Project` مانده؛ `Calendar` ی میلادی ⇒ `JalaliDatePicker`؛
// **هیچ فیلد «شرکت»** (سمت سرور از Global Defaults پر می‌شود — سنجیده‌ی SMO-M42).
'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { JalaliDatePicker } from '@atlas/persian-date'
import {
  AsyncCombobox,
  type AsyncComboboxOption,
  Button,
  Input,
  Label,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@atlas/ui'
import { useCreateProject } from '../_hooks'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-destructive">{message}</p>
}

export function NewProjectSheet({ open, onOpenChange }: Props) {
  const router = useRouter()
  const createMutation = useCreateProject()

  const [projectName, setProjectName] = useState('')
  const [customer, setCustomer] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const loadCustomerOptions = useCallback(async (q: string): Promise<AsyncComboboxOption[]> => {
    const res = await fetch(`/api/pm/lookup?doctype=customer&q=${encodeURIComponent(q)}`)
    const json = (await res.json()) as { success: boolean; data?: { items: AsyncComboboxOption[] } }
    if (!json.success) return []
    return json.data?.items ?? []
  }, [])

  useEffect(() => {
    if (open) {
      setProjectName('')
      setCustomer('')
      setStartDate('')
      setEndDate('')
      setErrors({})
    }
  }, [open])

  function validate(): boolean {
    const errs: Record<string, string> = {}
    if (projectName.trim().length < 2) errs.projectName = 'نام پروژه الزامی است (حداقل ۲ نویسه)'
    if (startDate && endDate && endDate < startDate) errs.endDate = 'تاریخ پایان نمی‌تواند پیش از شروع باشد'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  async function handleSubmit() {
    if (!validate()) return
    try {
      await createMutation.mutateAsync({
        project_name: projectName.trim(),
        customer: customer.trim() || null,
        expected_start_date: startDate || null,
        expected_end_date: endDate || null,
      })
      onOpenChange(false)
      // عددهای بالای صفحه سمت سرور ساخته می‌شوند (`force-dynamic`، بی کش tag دار)
      // ⇒ پس از ساخت، صفحه را تازه می‌کنیم تا شمارش «باز» هم جلو برود.
      router.refresh()
    } catch {
      // پیام خطا را hook با toast نشان داده است.
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>پروژه‌ی تازه</SheetTitle>
        </SheetHeader>
        <SheetBody className="space-y-5">
          <div>
            <Label htmlFor="pm-project-name">نام پروژه</Label>
            <Input
              id="pm-project-name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="مثال: استقرار سامانه‌ی حضور و غیاب"
              className="mt-1.5"
            />
            <FieldError message={errors.projectName} />
          </div>

          <div>
            <Label>مشتری (اختیاری)</Label>
            <AsyncCombobox
              value={customer}
              onChange={setCustomer}
              loadOptions={loadCustomerOptions}
              placeholder="جستجوی مشتری در ERP…"
              searchPlaceholder="نام مشتری…"
              emptyText="مشتری پیدا نشد"
              allowClear
              className="mt-1.5"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              نام دقیق مشتری در ERP باید انتخاب شود.
            </p>
          </div>

          <div>
            <Label>تاریخ شروع (اختیاری)</Label>
            <div className="mt-1.5">
              <JalaliDatePicker value={startDate} onChange={setStartDate} placeholder="انتخاب تاریخ شروع" />
            </div>
          </div>

          <div>
            <Label>مهلت پایان (اختیاری)</Label>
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
        </SheetBody>
        <SheetFooter className="flex-row justify-end gap-2.5">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>
            انصراف
          </Button>
          <Button variant="primary" onClick={handleSubmit} disabled={createMutation.isPending}>
            {createMutation.isPending ? 'در حال ثبت…' : 'ساخت پروژه'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
