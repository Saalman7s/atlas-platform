// Source: apps/etebar/app/dashboard/contracts/_components/contract-form.tsx (ساختار فرم + Sheet برای ایجاد/ویرایش)
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker'
import { createEventSchema, type CreateEventValues } from '@/lib/validations/event'
import { useCreateEvent, useUpdateEvent } from '@/hooks/use-events'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export type EventFormValues = {
  id?: string
  name: string
  startDate: string
  endDate: string
  cardStart: number
  cardCount: number
}

export function EventFormSheet({
  open,
  onOpenChange,
  event,
  defaultCardStart,
  defaultCardCount,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  event?: EventFormValues | null
  defaultCardStart?: number
  defaultCardCount?: number
}) {
  const createMutation = useCreateEvent()
  const updateMutation = useUpdateEvent(event?.id ?? '')
  const isEdit = !!event?.id

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<CreateEventValues>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      name: '',
      startDate: '',
      endDate: '',
      cardStart: defaultCardStart ?? 100,
      cardCount: defaultCardCount ?? 500,
    },
  })

  useEffect(() => {
    if (open) {
      reset(
        event
          ? { name: event.name, startDate: event.startDate, endDate: event.endDate, cardStart: event.cardStart, cardCount: event.cardCount }
          : { name: '', startDate: '', endDate: '', cardStart: defaultCardStart ?? 100, cardCount: defaultCardCount ?? 500 }
      )
    }
  }, [open, event, defaultCardStart, defaultCardCount, reset])

  async function onSubmit(values: CreateEventValues) {
    if (isEdit) {
      await updateMutation.mutateAsync(values)
    } else {
      await createMutation.mutateAsync(values)
    }
    onOpenChange(false)
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{isEdit ? 'ویرایش دوره' : 'دوره‌ی جدید'}</SheetTitle>
        </SheetHeader>
        <SheetBody className="overflow-y-auto">
          <form id="event-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="name">نام دوره / مناسبت <span className="text-destructive">*</span></Label>
              <Input id="name" {...register('name')} placeholder="مثال: اربعین ۱۴۰۵" />
              <FieldError message={errors.name?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="startDate">تاریخ شروع <span className="text-destructive">*</span></Label>
              <JalaliDatePicker value={watch('startDate')} onChange={(v) => setValue('startDate', v, { shouldValidate: true })} error={!!errors.startDate} />
              <FieldError message={errors.startDate?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDate">تاریخ پایان <span className="text-destructive">*</span></Label>
              <JalaliDatePicker value={watch('endDate')} onChange={(v) => setValue('endDate', v, { shouldValidate: true })} error={!!errors.endDate} />
              <FieldError message={errors.endDate?.message} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="cardStart">شماره شروع کارت <span className="text-destructive">*</span></Label>
                <Input id="cardStart" type="number" min={1} {...register('cardStart', { valueAsNumber: true })} />
                <FieldError message={errors.cardStart?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cardCount">تعداد کارت <span className="text-destructive">*</span></Label>
                <Input id="cardCount" type="number" min={1} {...register('cardCount', { valueAsNumber: true })} />
                <FieldError message={errors.cardCount?.message} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              بازه‌ی شماره کارت: {watch('cardStart') || 0} تا {(watch('cardStart') || 0) + (watch('cardCount') || 0) - 1}
            </p>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>انصراف</Button>
          <Button form="event-form" type="submit" variant="primary" disabled={isPending}>
            {isPending ? 'در حال ذخیره...' : isEdit ? 'ذخیره تغییرات' : 'ثبت دوره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
