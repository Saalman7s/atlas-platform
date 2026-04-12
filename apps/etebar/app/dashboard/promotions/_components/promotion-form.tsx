'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { createPromotionSchema, updatePromotionSchema, CreatePromotionValues, UpdatePromotionValues } from '@/lib/validations/promotion'
import { useCreatePromotion, useUpdatePromotion } from '@/hooks/use-promotions'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { promotionTypeLabels, promotionChannelLabels, PROMOTION_TYPES, PROMOTION_CHANNELS } from '@/lib/constants/promotion'
import { useNumberInput } from '@/hooks/use-number-input'
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker'

function generatePromoCode() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const rand = Math.floor(100 + Math.random() * 900)
  return `PRO-${y}${m}${day}-${rand}`
}

interface PromotionFormProps {
  initialData?: Partial<CreatePromotionValues> & { id?: string; status?: string }
  isEdit?: boolean
}

export function PromotionForm({ initialData, isEdit }: PromotionFormProps) {
  const router = useRouter()
  const createPromotion = useCreatePromotion()
  const updatePromotion = useUpdatePromotion()
  const budgetInput = useNumberInput(initialData?.budget ?? 0)

  const isDraft = !isEdit || initialData?.status === 'DRAFT'
  const schema = isDraft ? createPromotionSchema : updatePromotionSchema

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<CreatePromotionValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      code: initialData?.code ?? generatePromoCode(),
      title: initialData?.title ?? '',
      type: (initialData?.type as CreatePromotionValues['type']) ?? 'DIGITAL',
      channel: (initialData?.channel as CreatePromotionValues['channel']) ?? 'INSTAGRAM',
      startDate: initialData?.startDate ?? '',
      endDate: initialData?.endDate ?? '',
      budget: initialData?.budget ?? 0,
      targetAudience: initialData?.targetAudience ?? '',
      expectedROI: initialData?.expectedROI ?? undefined,
      description: initialData?.description ?? '',
    },
  })

  const handleBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const num = budgetInput.onChange(e.target.value)
    setValue('budget', num, { shouldValidate: true })
  }

  const onSubmit = async (data: CreatePromotionValues) => {
    if (isEdit && initialData?.id) {
      await updatePromotion.mutateAsync({ id: initialData.id, data: data as UpdatePromotionValues })
    } else {
      await createPromotion.mutateAsync(data)
    }
    router.push('/dashboard/promotions')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* اطلاعات اصلی */}
      <div className="card p-6">
        <h3 className="font-semibold mb-5 flex items-center gap-2 text-base">
          <KeenIcon icon="abstract-14" className="text-primary" />
          اطلاعات تبلیغ
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <Label>کد تبلیغ <span className="text-destructive">*</span></Label>
            <Input {...register('code')} placeholder="PRO-20250401-123" dir="ltr" readOnly={!isDraft} className={!isDraft ? 'opacity-60' : ''} />
            {errors.code && <p className="text-destructive text-xs">{errors.code.message}</p>}
          </div>

          <div className="space-y-1.5 md:col-span-1">
            <Label>عنوان تبلیغ <span className="text-destructive">*</span></Label>
            <Input {...register('title')} placeholder="عنوان تبلیغ را وارد کنید" />
            {errors.title && <p className="text-destructive text-xs">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>نوع تبلیغ <span className="text-destructive">*</span></Label>
            <Select defaultValue={watch('type')} onValueChange={(v) => setValue('type', v as CreatePromotionValues['type'])} disabled={!isDraft}>
              <SelectTrigger><SelectValue placeholder="انتخاب نوع" /></SelectTrigger>
              <SelectContent>
                {PROMOTION_TYPES.map((t) => <SelectItem key={t} value={t}>{promotionTypeLabels[t]}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.type && <p className="text-destructive text-xs">{errors.type.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>کانال تبلیغاتی <span className="text-destructive">*</span></Label>
            <Select defaultValue={watch('channel')} onValueChange={(v) => setValue('channel', v as CreatePromotionValues['channel'])} disabled={!isDraft}>
              <SelectTrigger><SelectValue placeholder="انتخاب کانال" /></SelectTrigger>
              <SelectContent>
                {PROMOTION_CHANNELS.map((c) => <SelectItem key={c} value={c}>{promotionChannelLabels[c]}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.channel && <p className="text-destructive text-xs">{errors.channel.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>تاریخ شروع <span className="text-destructive">*</span></Label>
            <JalaliDatePicker value={watch('startDate')} onChange={(v) => setValue('startDate', v, { shouldValidate: true })} disabled={!isDraft} error={!!errors.startDate} />
            {errors.startDate && <p className="text-destructive text-xs">{errors.startDate.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>تاریخ پایان <span className="text-destructive">*</span></Label>
            <JalaliDatePicker value={watch('endDate')} onChange={(v) => setValue('endDate', v, { shouldValidate: true })} error={!!errors.endDate} />
            {errors.endDate && <p className="text-destructive text-xs">{errors.endDate.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>بودجه (ریال) <span className="text-destructive">*</span></Label>
            <Input value={budgetInput.display} onChange={handleBudgetChange} placeholder="مثال: 50,000,000" dir="ltr" />
            {errors.budget && <p className="text-destructive text-xs">{errors.budget.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>بازگشت سرمایه مورد انتظار (%)</Label>
            <Input type="number" step="0.1" min="0" max="1000" {...register('expectedROI', { valueAsNumber: true })} placeholder="مثال: 150" dir="ltr" />
            {errors.expectedROI && <p className="text-destructive text-xs">{errors.expectedROI.message}</p>}
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label>مخاطب هدف</Label>
            <Input {...register('targetAudience')} placeholder="مثال: کارمندان ۲۵ تا ۴۵ ساله" />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label>توضیحات</Label>
            <textarea {...register('description')} rows={3} placeholder="توضیحات اختیاری..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none" />
          </div>
        </div>
      </div>

      {/* دکمه‌ها */}
      <div className="card p-5 flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.push('/dashboard/promotions')} disabled={isSubmitting}>انصراف</Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? <><span className="loading loading-spinner loading-sm me-2"></span>در حال ذخیره...</> : <><KeenIcon icon="check" className="me-1" />{isEdit ? 'بروزرسانی' : 'ثبت تبلیغ'}</>}
        </Button>
      </div>
    </form>
  )
}
