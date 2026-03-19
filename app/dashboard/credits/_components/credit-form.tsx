'use client'

import { useState, useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { creditFormSchema, type CreditFormValues } from '@/lib/validations/credit'
import { useCreateCredit, useUpdateCredit } from '@/hooks/use-credits'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { KeenIcon } from '@/components/ui/keenicons'
import { PersonnelSelector } from './personnel-selector'
import { InstallmentPreview } from './installment-preview'
import { creditTypeLabels, INSTALLMENT_OPTIONS } from '@/lib/constants/credit'
import { formatNumber } from '@/lib/utils/format'

interface CreditFormProps {
  creditId?: string
  defaultValues?: Partial<CreditFormValues>
}

export function CreditForm({ creditId, defaultValues }: CreditFormProps) {
  const router = useRouter()
  const createCredit = useCreateCredit()
  const updateCredit = useUpdateCredit(creditId ?? '')
  const isEdit = !!creditId

  const [amountDisplay, setAmountDisplay] = useState(
    defaultValues?.totalAmount ? formatNumber(defaultValues.totalAmount) : ''
  )

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreditFormValues>({
    resolver: zodResolver(creditFormSchema) as any,
    defaultValues: {
      personnelId: '',
      creditType: 'LOAN',
      totalAmount: 0,
      installmentCount: 12,
      interestRate: 0,
      startDate: '',
      description: '',
      ...defaultValues,
    },
  })

  const watchedAmount = watch('totalAmount')
  const watchedCount = watch('installmentCount')
  const watchedRate = watch('interestRate')
  const watchedStart = watch('startDate')

  function handleAmountChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value.replace(/[^0-9]/g, '')
    const num = parseInt(raw) || 0
    setValue('totalAmount', num, { shouldValidate: true })
    setAmountDisplay(num > 0 ? formatNumber(num) : '')
  }

  async function onSubmit(data: CreditFormValues) {
    if (isEdit) {
      await updateCredit.mutateAsync(data)
    } else {
      await createCredit.mutateAsync(data)
    }
    router.push('/dashboard/credits')
  }

  function FieldError({ name }: { name: keyof CreditFormValues }) {
    const msg = errors[name]?.message as string | undefined
    if (!msg) return null
    return <p className="text-destructive text-xs mt-1">{msg}</p>
  }

  return (
    <form onSubmit={handleSubmit(onSubmit as any)} noValidate className="space-y-6">
      {/* بخش ۱: انتخاب پرسنل */}
      <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <KeenIcon icon="profile-user" className="text-primary" />
          انتخاب پرسنل
        </h3>
        <Controller
          name="personnelId"
          control={control}
          render={({ field }) => (
            <PersonnelSelector
              value={field.value}
              onChange={field.onChange}
              error={errors.personnelId?.message}
            />
          )}
        />
      </div>

      {/* بخش ۲: اطلاعات اعتبار */}
      <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <KeenIcon icon="wallet" className="text-success" />
          اطلاعات اعتبار
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* نوع اعتبار */}
          <div>
            <Label htmlFor="creditType" className="mb-1.5 block required">
              نوع اعتبار <span className="text-destructive">*</span>
            </Label>
            <select
              id="creditType"
              {...register('creditType')}
              className={`w-full rounded-lg border px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring ${errors.creditType ? 'border-destructive' : 'border-input'}`}
            >
              {Object.entries(creditTypeLabels).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <FieldError name="creditType" />
          </div>

          {/* مبلغ کل */}
          <div>
            <Label htmlFor="totalAmount" className="mb-1.5 block">
              مبلغ کل (ریال) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="totalAmount"
              type="text"
              dir="ltr"
              placeholder="مثال: ۵۰,۰۰۰,۰۰۰"
              value={amountDisplay}
              onChange={handleAmountChange}
              className={errors.totalAmount ? 'border-destructive' : ''}
              aria-label="مبلغ کل اعتبار"
            />
            <FieldError name="totalAmount" />
          </div>

          {/* تعداد اقساط */}
          <div>
            <Label htmlFor="installmentCount" className="mb-1.5 block">
              تعداد اقساط <span className="text-destructive">*</span>
            </Label>
            <select
              id="installmentCount"
              {...register('installmentCount', { valueAsNumber: true })}
              className={`w-full rounded-lg border px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring ${errors.installmentCount ? 'border-destructive' : 'border-input'}`}
            >
              {INSTALLMENT_OPTIONS.map(n => (
                <option key={n} value={n}>{n} قسط</option>
              ))}
            </select>
            <FieldError name="installmentCount" />
          </div>

          {/* نرخ سود */}
          <div>
            <Label htmlFor="interestRate" className="mb-1.5 block">
              نرخ سود سالانه (٪)
            </Label>
            <Input
              id="interestRate"
              type="number"
              dir="ltr"
              placeholder="مثال: 18"
              step="0.5"
              min="0"
              max="100"
              {...register('interestRate', { valueAsNumber: true })}
              className={errors.interestRate ? 'border-destructive' : ''}
            />
            <FieldError name="interestRate" />
          </div>

          {/* تاریخ شروع */}
          <div>
            <Label htmlFor="startDate" className="mb-1.5 block">
              تاریخ شروع اقساط (شمسی) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="startDate"
              type="text"
              dir="ltr"
              placeholder="مثال: 1404/02/01"
              {...register('startDate')}
              className={errors.startDate ? 'border-destructive' : ''}
            />
            <FieldError name="startDate" />
          </div>

          {/* توضیحات */}
          <div className="md:col-span-2">
            <Label htmlFor="description" className="mb-1.5 block">توضیحات</Label>
            <textarea
              id="description"
              rows={3}
              placeholder="توضیحات اختیاری..."
              {...register('description')}
              className={`w-full rounded-lg border px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none ${errors.description ? 'border-destructive' : 'border-input'}`}
            />
            <FieldError name="description" />
          </div>
        </div>
      </div>

      {/* بخش ۳: پیش‌نمایش اقساط */}
      <div>
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <KeenIcon icon="chart-line" className="text-primary" />
          پیش‌نمایش اقساط
        </h3>
        <InstallmentPreview
          totalAmount={watchedAmount}
          installmentCount={watchedCount}
          interestRate={watchedRate ?? 0}
          startDate={watchedStart}
        />
      </div>

      {/* دکمه‌ها */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/dashboard/credits')}
          disabled={isSubmitting}
        >
          انصراف
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin me-2" />
              در حال ثبت...
            </>
          ) : (
            <>
              <KeenIcon icon="check" className="me-2 text-sm" />
              {isEdit ? 'ذخیره تغییرات' : 'ثبت اعتبار'}
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
