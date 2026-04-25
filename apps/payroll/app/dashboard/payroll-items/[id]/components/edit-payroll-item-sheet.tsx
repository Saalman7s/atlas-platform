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
import { ScrollArea } from '@/components/ui/scroll-area'

const editSchema = z.object({
  workDays: z.number().min(0).max(31),
  vacationDays: z.number().min(0).max(31),
  overtimeHours: z.number().min(0),
  overtimeHourlyRate: z.number().min(0),
  fridayWorkDays: z.number().min(0),
  holidayWorkDays: z.number().min(0),
  missionDays: z.number().min(0),
  miscellaneous: z.number().min(0),
  marriageBenefit: z.number().min(0),
  attractionBonusDays: z.number().min(0),
  alimony: z.number().min(0),
  childSupport: z.number().min(0),
  assistance: z.number().min(0),
  clothingDeduction: z.number().min(0),
  supplementaryInsuranceVoluntaryCount: z.number().min(0),
  supplementaryInsuranceCommittedCount: z.number().min(0),
  eidBonus: z.number().min(0),
  seniorityBonus: z.number().min(0),
  foodSupplement: z.number().min(0),
  foodAllowance: z.number().min(0),
  sportsAllowance: z.number().min(0),
  transportAllowance: z.number().min(0),
  schoolAllowance: z.number().min(0),
  kindergartenAllowance: z.number().min(0),
  birthBonus: z.number().min(0),
  religiousBonus: z.number().min(0),
  culturalBonus: z.number().min(0),
})

type EditFormValues = z.infer<typeof editSchema>

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemId: string
  defaultValues: Partial<EditFormValues>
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
    defaultValues: {
      workDays: 0,
      vacationDays: 0,
      overtimeHours: 0,
      overtimeHourlyRate: 0,
      fridayWorkDays: 0,
      holidayWorkDays: 0,
      missionDays: 0,
      miscellaneous: 0,
      marriageBenefit: 0,
      attractionBonusDays: 0,
      alimony: 0,
      childSupport: 0,
      assistance: 0,
      clothingDeduction: 0,
      supplementaryInsuranceVoluntaryCount: 0,
      supplementaryInsuranceCommittedCount: 0,
      eidBonus: 0,
      seniorityBonus: 0,
      foodSupplement: 0,
      foodAllowance: 0,
      sportsAllowance: 0,
      transportAllowance: 0,
      schoolAllowance: 0,
      kindergartenAllowance: 0,
      birthBonus: 0,
      religiousBonus: 0,
      culturalBonus: 0,
      ...defaultValues,
    },
  })

  const onSubmit = async (data: EditFormValues) => {
    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/payroll-items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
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
      <SheetContent side="left" className="w-full sm:max-w-2xl flex flex-col">
        <SheetHeader>
          <SheetTitle>ویرایش اطلاعات حقوقی (نسخه کامل)</SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 -mx-6 px-6">
          <SheetBody>
            <form id="edit-payroll-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* بخش حضور و غیاب */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold border-b pb-2">حضور و غیاب</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="workDays">روز کار</Label>
                    <Input
                      id="workDays"
                      type="number"
                      {...form.register('workDays', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="vacationDays">روز مرخصی</Label>
                    <Input
                      id="vacationDays"
                      type="number"
                      {...form.register('vacationDays', { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>

              {/* بخش اضافه کار */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold border-b pb-2">اضافه کار</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="overtimeHours">ساعت اضافه کار</Label>
                    <Input
                      id="overtimeHours"
                      type="number"
                      {...form.register('overtimeHours', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="overtimeHourlyRate">نرخ ساعتی اضافه کار</Label>
                    <Input
                      id="overtimeHourlyRate"
                      type="number"
                      {...form.register('overtimeHourlyRate', { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>

              {/* بخش کار در روزهای تعطیل */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold border-b pb-2">کار در روزهای تعطیل</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fridayWorkDays">روز کار جمعه</Label>
                    <Input
                      id="fridayWorkDays"
                      type="number"
                      {...form.register('fridayWorkDays', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="holidayWorkDays">روز کار تعطیل</Label>
                    <Input
                      id="holidayWorkDays"
                      type="number"
                      {...form.register('holidayWorkDays', { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>

              {/* بخش ماموریت و پاداش */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold border-b pb-2">ماموریت و پاداش‌ها</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="missionDays">روز ماموریت</Label>
                    <Input
                      id="missionDays"
                      type="number"
                      {...form.register('missionDays', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="marriageBenefit">کمک هزینه ازدواج</Label>
                    <Input
                      id="marriageBenefit"
                      type="number"
                      {...form.register('marriageBenefit', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="attractionBonusDays">روزهای پاداش جذب</Label>
                    <Input
                      id="attractionBonusDays"
                      type="number"
                      {...form.register('attractionBonusDays', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="eidBonus">عیدی</Label>
                    <Input
                      id="eidBonus"
                      type="number"
                      {...form.register('eidBonus', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="seniorityBonus">پاداش سنوات</Label>
                    <Input
                      id="seniorityBonus"
                      type="number"
                      {...form.register('seniorityBonus', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="birthBonus">پاداش تولد</Label>
                    <Input
                      id="birthBonus"
                      type="number"
                      {...form.register('birthBonus', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="religiousBonus">پاداش مذهبی</Label>
                    <Input
                      id="religiousBonus"
                      type="number"
                      {...form.register('religiousBonus', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="culturalBonus">پاداش فرهنگی</Label>
                    <Input
                      id="culturalBonus"
                      type="number"
                      {...form.register('culturalBonus', { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>

              {/* بخش کمک هزینه‌ها */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold border-b pb-2">کمک هزینه‌ها</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="foodSupplement">بن غذا</Label>
                    <Input
                      id="foodSupplement"
                      type="number"
                      {...form.register('foodSupplement', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="foodAllowance">کمک هزینه غذا</Label>
                    <Input
                      id="foodAllowance"
                      type="number"
                      {...form.register('foodAllowance', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sportsAllowance">کمک هزینه ورزش</Label>
                    <Input
                      id="sportsAllowance"
                      type="number"
                      {...form.register('sportsAllowance', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="transportAllowance">کمک هزینه ایاب و ذهاب</Label>
                    <Input
                      id="transportAllowance"
                      type="number"
                      {...form.register('transportAllowance', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="schoolAllowance">کمک هزینه مدرسه</Label>
                    <Input
                      id="schoolAllowance"
                      type="number"
                      {...form.register('schoolAllowance', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="kindergartenAllowance">کمک هزینه مهدکودک</Label>
                    <Input
                      id="kindergartenAllowance"
                      type="number"
                      {...form.register('kindergartenAllowance', { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>

              {/* بخش کسورات */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold border-b pb-2">کسورات</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="alimony">نفقه</Label>
                    <Input
                      id="alimony"
                      type="number"
                      {...form.register('alimony', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="childSupport">مهریه</Label>
                    <Input
                      id="childSupport"
                      type="number"
                      {...form.register('childSupport', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="assistance">کمک</Label>
                    <Input
                      id="assistance"
                      type="number"
                      {...form.register('assistance', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clothingDeduction">کسر لباس</Label>
                    <Input
                      id="clothingDeduction"
                      type="number"
                      {...form.register('clothingDeduction', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplementaryInsuranceVoluntaryCount">تعداد بیمه تکمیلی اختیاری</Label>
                    <Input
                      id="supplementaryInsuranceVoluntaryCount"
                      type="number"
                      {...form.register('supplementaryInsuranceVoluntaryCount', { valueAsNumber: true })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="supplementaryInsuranceCommittedCount">تعداد بیمه تکمیلی متعهد</Label>
                    <Input
                      id="supplementaryInsuranceCommittedCount"
                      type="number"
                      {...form.register('supplementaryInsuranceCommittedCount', { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>

              {/* بخش متفرقه */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold border-b pb-2">متفرقه</h3>
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="miscellaneous">متفرقه</Label>
                    <Input
                      id="miscellaneous"
                      type="number"
                      {...form.register('miscellaneous', { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>
            </form>
          </SheetBody>
        </ScrollArea>

        <SheetFooter className="mt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            انصراف
          </Button>
          <Button
            type="submit"
            form="edit-payroll-form"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <KeenIcon icon="loading" className="size-4 animate-spin me-2" />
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
