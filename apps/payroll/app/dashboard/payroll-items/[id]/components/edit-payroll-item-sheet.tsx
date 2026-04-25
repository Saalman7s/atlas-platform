// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-inventory/components/product-form-sheet.tsx
'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@/components/ui/sheet'
import { KeenIcon } from '@/components/ui/keen-icon'
import { toast } from 'sonner'

const editSchema = z.object({
  workDays: z.number().min(0).max(31),
  vacationDays: z.number().min(0).max(31),
  overtimeHours: z.number().min(0),
  overtimeHourlyRate: z.number().min(0),
  fridayWorkDays: z.number().min(0),
  holidayWorkDays: z.number().min(0),
  missionDays: z.number().min(0),
  miscellaneous: z.number().min(0),
  alimony: z.number().min(0),
  childSupport: z.number().min(0),
  assistance: z.number().min(0),
})

type EditFormValues = z.infer<typeof editSchema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemId: string
  defaultValues: EditFormValues
  onSuccess: () => void
}

export function EditPayrollItemSheet({
  open,
  onOpenChange,
  itemId,
  defaultValues,
  onSuccess,
}: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues,
  })

  const onSubmit = async (data: EditFormValues) => {
    setIsSubmitting(true)
    try {
      const overtimeAmount = data.overtimeHours * data.overtimeHourlyRate

      const response = await fetch(`/api/payroll-items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          overtimeAmount,
        }),
      })

      if (!response.ok) throw new Error('Failed to update')

      toast.success('اطلاعات با موفقیت به‌روزرسانی شد')
      onOpenChange(false)
      onSuccess()
    } catch (error) {
      toast.error('خطا در به‌روزرسانی اطلاعات')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>ویرایش اطلاعات حقوقی</SheetTitle>
        </SheetHeader>

        <SheetBody>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="workDays">روز کار</Label>
                  <Input
                    id="workDays"
                    type="number"
                    {...form.register('workDays', { valueAsNumber: true })}
                  />
                  {form.formState.errors.workDays && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.workDays.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="vacationDays">مرخصی</Label>
                  <Input
                    id="vacationDays"
                    type="number"
                    {...form.register('vacationDays', { valueAsNumber: true })}
                  />
                  {form.formState.errors.vacationDays && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.vacationDays.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="overtimeHours">ساعت اضافه‌کار</Label>
                  <Input
                    id="overtimeHours"
                    type="number"
                    {...form.register('overtimeHours', { valueAsNumber: true })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="overtimeHourlyRate">نرخ ساعتی</Label>
                  <Input
                    id="overtimeHourlyRate"
                    type="number"
                    {...form.register('overtimeHourlyRate', { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fridayWorkDays">روز جمعه</Label>
                  <Input
                    id="fridayWorkDays"
                    type="number"
                    {...form.register('fridayWorkDays', { valueAsNumber: true })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="holidayWorkDays">روز تعطیل</Label>
                  <Input
                    id="holidayWorkDays"
                    type="number"
                    {...form.register('holidayWorkDays', { valueAsNumber: true })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="missionDays">روز ماموریت</Label>
                  <Input
                    id="missionDays"
                    type="number"
                    {...form.register('missionDays', { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="miscellaneous">متفرقه</Label>
                <Input
                  id="miscellaneous"
                  type="number"
                  {...form.register('miscellaneous', { valueAsNumber: true })}
                />
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold mb-3">کسورات</h4>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="assistance">کمک</Label>
                    <Input
                      id="assistance"
                      type="number"
                      {...form.register('assistance', { valueAsNumber: true })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="alimony">نفقه</Label>
                    <Input
                      id="alimony"
                      type="number"
                      {...form.register('alimony', { valueAsNumber: true })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="childSupport">حضانت</Label>
                    <Input
                      id="childSupport"
                      type="number"
                      {...form.register('childSupport', { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>
            </div>
          </form>
        </SheetBody>

        <SheetFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            لغو
          </Button>
          <Button
            onClick={form.handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <KeenIcon icon="loading" className="animate-spin me-2" />
                در حال ذخیره...
              </>
            ) : (
              'ذخیره تغییرات'
            )}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
