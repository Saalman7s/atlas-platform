// Source: apps/etebar/app/dashboard/contracts/_components/contract-form.tsx (ساختار فرم + Sheet برای ایجاد/ویرایش)
'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { createEventSchema, type CreateEventValues } from '@/bonyad/lib/hosting/validations/event'
import { mealSlotLabels } from '@/bonyad/lib/hosting/constants/meal'
import { useCreateEvent, useUpdateEvent } from '@/bonyad/hooks/use-events'
import { useSystemSettings } from '@/bonyad/hooks/use-system-settings'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export type EventFormValues = {
  id?: string
  name: string
  startDate: string
  startSlot: CreateEventValues['startSlot']
  endDate: string
  endSlot: CreateEventValues['endSlot']
  cardStart: number
  cardCount: number
  khademCardStart?: number
  khademCardCount?: number
  breakfastStart: string
  breakfastEnd: string
  lunchStart: string
  lunchEnd: string
  dinnerStart: string
  dinnerEnd: string
}

export type EventMealDefaults = {
  breakfastStart: string
  breakfastEnd: string
  lunchStart: string
  lunchEnd: string
  dinnerStart: string
  dinnerEnd: string
}

const FALLBACK_MEAL_DEFAULTS: EventMealDefaults = {
  breakfastStart: '06:00',
  breakfastEnd: '08:00',
  lunchStart: '12:00',
  lunchEnd: '14:00',
  dinnerStart: '19:00',
  dinnerEnd: '21:00',
}

export function EventFormSheet({
  open,
  onOpenChange,
  event,
  defaultCardStart,
  defaultCardCount,
  defaultKhademCardStart,
  defaultKhademCardCount,
  defaultMeals,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  event?: EventFormValues | null
  defaultCardStart?: number
  defaultCardCount?: number
  defaultKhademCardStart?: number
  defaultKhademCardCount?: number
  defaultMeals?: EventMealDefaults
}) {
  const createMutation = useCreateEvent()
  const updateMutation = useUpdateEvent(event?.id ?? '')
  const { data: settingsData } = useSystemSettings()
  const isEdit = !!event?.id
  const meals = defaultMeals ?? FALLBACK_MEAL_DEFAULTS
  const maleCapacity = settingsData?.data?.maleCapacity as number | null | undefined
  const femaleCapacity = settingsData?.data?.femaleCapacity as number | null | undefined

  const { register, handleSubmit, setValue, watch, reset, control, formState: { errors } } = useForm<CreateEventValues>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      name: '',
      startDate: '',
      startSlot: 'BEFORE_BREAKFAST',
      endDate: '',
      endSlot: 'AFTER_DINNER',
      cardStart: defaultCardStart ?? 100,
      cardCount: defaultCardCount ?? 500,
      khademCardStart: defaultKhademCardStart ?? 1000,
      khademCardCount: defaultKhademCardCount ?? 200,
      ...meals,
    },
  })

  useEffect(() => {
    if (open) {
      reset(
        event
          ? {
              name: event.name,
              startDate: event.startDate,
              startSlot: event.startSlot,
              endDate: event.endDate,
              endSlot: event.endSlot,
              cardStart: event.cardStart,
              cardCount: event.cardCount,
              khademCardStart: event.khademCardStart ?? defaultKhademCardStart ?? 1000,
              khademCardCount: event.khademCardCount ?? defaultKhademCardCount ?? 200,
              breakfastStart: event.breakfastStart,
              breakfastEnd: event.breakfastEnd,
              lunchStart: event.lunchStart,
              lunchEnd: event.lunchEnd,
              dinnerStart: event.dinnerStart,
              dinnerEnd: event.dinnerEnd,
            }
          : {
              name: '',
              startDate: '',
              startSlot: 'BEFORE_BREAKFAST',
              endDate: '',
              endSlot: 'AFTER_DINNER',
              cardStart: defaultCardStart ?? 100,
              cardCount: defaultCardCount ?? 500,
              khademCardStart: defaultKhademCardStart ?? 1000,
              khademCardCount: defaultKhademCardCount ?? 200,
              ...meals,
            }
      )
    }
  }, [open, event, defaultCardStart, defaultCardCount, defaultKhademCardStart, defaultKhademCardCount, meals, reset])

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
            <div className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
              ظرفیت این دوره: {maleCapacity ?? 'نامحدود'} آقا / {femaleCapacity ?? 'نامحدود'} خانم — طبق تنظیمات؛ برای
              تغییر به تنظیمات {'>'} اطلاعات مجموعه مراجعه کنید.
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="startDate">تاریخ شروع <span className="text-destructive">*</span></Label>
                <JalaliDatePicker value={watch('startDate')} onChange={(v) => setValue('startDate', v, { shouldValidate: true })} error={!!errors.startDate} />
                <FieldError message={errors.startDate?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="startSlot">موقعیت شروع <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="startSlot"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(mealSlotLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={errors.startSlot?.message} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="endDate">تاریخ پایان <span className="text-destructive">*</span></Label>
                <JalaliDatePicker value={watch('endDate')} onChange={(v) => setValue('endDate', v, { shouldValidate: true })} error={!!errors.endDate} />
                <FieldError message={errors.endDate?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="endSlot">موقعیت پایان <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="endSlot"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(mealSlotLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={errors.endSlot?.message} />
              </div>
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
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="khademCardStart">شماره شروع کارت خادم</Label>
                <Input id="khademCardStart" type="number" min={1} {...register('khademCardStart', { valueAsNumber: true })} />
                <FieldError message={errors.khademCardStart?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="khademCardCount">تعداد کارت خادم</Label>
                <Input id="khademCardCount" type="number" min={1} {...register('khademCardCount', { valueAsNumber: true })} />
                <FieldError message={errors.khademCardCount?.message} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              بازه‌ی شماره کارت خادم: {watch('khademCardStart') || 0} تا {(watch('khademCardStart') || 0) + (watch('khademCardCount') || 0) - 1}
            </p>
            <div className="space-y-3">
              <Label>بازه‌ی وعده‌های غذایی این دوره</Label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="breakfastStart" className="text-xs font-normal">شروع صبحانه</Label>
                  <Input id="breakfastStart" type="time" {...register('breakfastStart')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="breakfastEnd" className="text-xs font-normal">پایان صبحانه</Label>
                  <Input id="breakfastEnd" type="time" {...register('breakfastEnd')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lunchStart" className="text-xs font-normal">شروع ناهار</Label>
                  <Input id="lunchStart" type="time" {...register('lunchStart')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lunchEnd" className="text-xs font-normal">پایان ناهار</Label>
                  <Input id="lunchEnd" type="time" {...register('lunchEnd')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dinnerStart" className="text-xs font-normal">شروع شام</Label>
                  <Input id="dinnerStart" type="time" {...register('dinnerStart')} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dinnerEnd" className="text-xs font-normal">پایان شام</Label>
                  <Input id="dinnerEnd" type="time" {...register('dinnerEnd')} />
                </div>
              </div>
            </div>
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
