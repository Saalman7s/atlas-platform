// Source: apps/mizban/app/dashboard/guests/groups/[id]/_components/group-vehicles-card.tsx (الگوی کارت با toggle فرم ویرایش)
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toJalali } from '@atlas/persian-date'
import { Button } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { mealSlotLabels, mealSlotOrder } from '@/bonyad/lib/hosting/constants/meal'
import { groupScheduleSchema, type GroupScheduleValues } from '@/bonyad/lib/hosting/validations/reception'
import { useUpdateGroupSchedule } from '@/bonyad/hooks/use-reception'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export interface GroupScheduleInfo {
  entryDate: string | Date | null
  entrySlot: string | null
  exitDate: string | Date | null
  exitSlot: string | null
}

export function GroupScheduleCard({
  groupId,
  schedule,
  eventStartDate,
  eventEndDate,
  eventStartSlot,
  eventEndSlot,
  onUpdated,
}: {
  groupId: string
  schedule: GroupScheduleInfo
  eventStartDate: string
  eventEndDate: string
  eventStartSlot: string
  eventEndSlot: string
  /** برای صفحاتی که خودشان state محلی دارند (مثل پذیرش) و router.refresh() به‌تنهایی کافی نیست. */
  onUpdated?: (schedule: GroupScheduleInfo) => void
}) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const updateSchedule = useUpdateGroupSchedule(groupId)

  const toDateInput = (v: string | Date | null) => (v ? new Date(v).toISOString().slice(0, 10) : '')

  const { control, watch, setValue, handleSubmit, reset, formState: { errors } } = useForm<GroupScheduleValues>({
    resolver: zodResolver(groupScheduleSchema),
    defaultValues: {
      entryDate: toDateInput(schedule.entryDate),
      entrySlot: (schedule.entrySlot ?? undefined) as GroupScheduleValues['entrySlot'],
      exitDate: toDateInput(schedule.exitDate),
      exitSlot: (schedule.exitSlot ?? undefined) as GroupScheduleValues['exitSlot'],
    },
  })

  useEffect(() => {
    if (editing) {
      reset({
        entryDate: toDateInput(schedule.entryDate),
        entrySlot: (schedule.entrySlot ?? undefined) as GroupScheduleValues['entrySlot'],
        exitDate: toDateInput(schedule.exitDate),
        exitSlot: (schedule.exitSlot ?? undefined) as GroupScheduleValues['exitSlot'],
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing])

  const entryDateValue = watch('entryDate')
  const exitDateValue = watch('exitDate')
  const entrySlotValue = watch('entrySlot')
  const exitSlotValue = watch('exitSlot')

  const entrySlotOptions = Object.entries(mealSlotLabels).filter(
    ([value]) => entryDateValue !== eventStartDate || mealSlotOrder[value] >= mealSlotOrder[eventStartSlot]
  )
  const exitSlotOptions = Object.entries(mealSlotLabels).filter(
    ([value]) => exitDateValue !== eventEndDate || mealSlotOrder[value] <= mealSlotOrder[eventEndSlot]
  )

  useEffect(() => {
    if (entrySlotValue && !entrySlotOptions.some(([value]) => value === entrySlotValue)) {
      setValue('entrySlot', undefined as never)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryDateValue])

  useEffect(() => {
    if (exitSlotValue && !exitSlotOptions.some(([value]) => value === exitSlotValue)) {
      setValue('exitSlot', undefined as never)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exitDateValue])

  async function onSubmit(values: GroupScheduleValues) {
    await updateSchedule.mutateAsync(values, {
      onSuccess: () => {
        setEditing(false)
        onUpdated?.(values)
        router.refresh()
      },
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>بازه‌ی ورود/خروج اعلامی</CardTitle>
        </CardHeading>
        {!editing && (
          <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
            {schedule.entryDate ? 'ویرایش' : 'ثبت بازه'}
          </Button>
        )}
      </CardHeader>
      {!editing ? (
        <CardContent className="p-0">
          {!schedule.entryDate ? (
            <p className="p-5 text-center text-sm text-secondary-foreground">بازه‌ای ثبت نشده است</p>
          ) : (
            <Table className="align-middle text-sm">
              <TableBody>
                <TableRow>
                  <TableCell className="py-2.5 min-w-32 text-secondary-foreground font-normal">ورود</TableCell>
                  <TableCell className="py-2.5">
                    {toJalali(schedule.entryDate as string)} — {mealSlotLabels[schedule.entrySlot ?? '']}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="py-2.5 text-secondary-foreground font-normal">خروج</TableCell>
                  <TableCell className="py-2.5">
                    {toJalali(schedule.exitDate as string)} — {mealSlotLabels[schedule.exitSlot ?? '']}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>روز ورود <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="entryDate"
                  render={({ field }) => (
                    <JalaliDatePicker
                      value={field.value}
                      onChange={field.onChange}
                      minDate={eventStartDate}
                      maxDate={eventEndDate}
                      error={!!errors.entryDate}
                    />
                  )}
                />
                <FieldError message={errors.entryDate?.message} />
              </div>
              <div className="space-y-1.5">
                <Label>موقعیت ورود <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="entrySlot"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue placeholder="انتخاب کنید" /></SelectTrigger>
                      <SelectContent>
                        {entrySlotOptions.map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={errors.entrySlot?.message} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>روز خروج <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="exitDate"
                  render={({ field }) => (
                    <JalaliDatePicker
                      value={field.value}
                      onChange={field.onChange}
                      minDate={eventStartDate}
                      maxDate={eventEndDate}
                      error={!!errors.exitDate}
                    />
                  )}
                />
                <FieldError message={errors.exitDate?.message} />
              </div>
              <div className="space-y-1.5">
                <Label>موقعیت خروج <span className="text-destructive">*</span></Label>
                <Controller
                  control={control}
                  name="exitSlot"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue placeholder="انتخاب کنید" /></SelectTrigger>
                      <SelectContent>
                        {exitSlotOptions.map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError message={errors.exitSlot?.message} />
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-end gap-2.5">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)}>انصراف</Button>
            <Button type="submit" variant="primary" size="sm" disabled={updateSchedule.isPending}>
              {updateSchedule.isPending ? 'در حال ذخیره...' : 'ذخیره'}
            </Button>
          </CardFooter>
        </form>
      )}
    </Card>
  )
}
