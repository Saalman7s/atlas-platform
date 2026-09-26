// Source: apps/bazaar/app/(protected)/accounting/books/components/book-set-form-sheet.tsx
// (فاز ۲۴ کارت ۴، همان الگو) — بدون mode="edit"، چون ویرایش دورهٔ ثبت‌شده در این کارت
// نیست (فقط تعریف/افتتاح، ت۱۰ در docs/bazaar/tasks/phase-24/PACK.md).
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/persian-date'
import { useCreateFiscalYear } from '../hooks/use-fiscal-years'
import {
  defaultFiscalYearFormValues,
  fiscalYearFormSchema,
  toFiscalYearPayload,
  type FiscalYearFormValues,
} from '../lib/validation'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function FiscalYearFormSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const formId = 'fiscal-year-form-new'
  const createMutation = useCreateFiscalYear()

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FiscalYearFormValues>({
    resolver: zodResolver(fiscalYearFormSchema),
    defaultValues: defaultFiscalYearFormValues,
  })

  useEffect(() => {
    if (!open) return
    reset(defaultFiscalYearFormValues)
  }, [open, reset])

  const startDate = watch('startDate')
  const endDate = watch('endDate')

  async function onSubmit(values: FiscalYearFormValues) {
    await createMutation.mutateAsync(toFiscalYearPayload(values))
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>دورهٔ مالی جدید</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-title`}>
                عنوان دوره <span className="text-destructive">*</span>
              </Label>
              <Input id={`${formId}-title`} placeholder="۱۴۰۵" {...register('title')} />
              <FieldError message={errors.title?.message} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-start`}>
                  تاریخ شروع <span className="text-destructive">*</span>
                </Label>
                <JalaliDatePicker
                  value={startDate}
                  onChange={(iso) => setValue('startDate', iso, { shouldDirty: true, shouldValidate: true })}
                  error={!!errors.startDate}
                  maxDate={endDate || undefined}
                />
                <FieldError message={errors.startDate?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-end`}>
                  تاریخ پایان <span className="text-destructive">*</span>
                </Label>
                <JalaliDatePicker
                  value={endDate}
                  onChange={(iso) => setValue('endDate', iso, { shouldDirty: true, shouldValidate: true })}
                  error={!!errors.endDate}
                  minDate={startDate || undefined}
                />
                <FieldError message={errors.endDate?.message} />
              </div>
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>
            انصراف
          </Button>
          <Button form={formId} type="submit" variant="primary" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'در حال ذخیره...' : 'ثبت دوره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
