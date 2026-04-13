'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker'
import { KeenIcon } from '@/components/ui/keenicons'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useContractList } from '@/hooks/use-contracts'
import { useCreateIntroduction, useIntroduction, useUpdateIntroduction } from '@/hooks/use-introductions'
import { useCreditList } from '@/hooks/use-credits'
import { useSupplierList } from '@/hooks/use-suppliers'
import { PersonnelSelector } from '@/app/dashboard/credits/_components/personnel-selector'
import { introductionFormSchema, type IntroductionFormValues } from '@/lib/validations/introduction'
import { formatCurrency } from '@/lib/utils'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-destructive">{message}</p>
}

export function IntroductionForm({ introductionId }: { introductionId?: string }) {
  const router = useRouter()
  const createIntroduction = useCreateIntroduction()
  const updateIntroduction = useUpdateIntroduction(introductionId ?? '')
  const { data: introData } = useIntroduction(introductionId ?? '')

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<IntroductionFormValues>({
    resolver: zodResolver(introductionFormSchema),
    defaultValues: {
      personnelId: '',
      supplierId: '',
      creditRequestId: '',
      contractId: '',
      introNumber: '',
      monthlyLimit: 0,
      expiryDate: '',
      note: '',
    },
  })

  const watchedPersonnelId = useWatch({ control, name: 'personnelId' })
  const watchedCreditId = useWatch({ control, name: 'creditRequestId' })
  const watchedSupplierId = useWatch({ control, name: 'supplierId' })
  const watchedContractId = useWatch({ control, name: 'contractId' })
  const watchedExpiryDate = useWatch({ control, name: 'expiryDate' })

  // اعتبارهای تأییدشده این پرسنل
  const { data: creditsData } = useCreditList({
    status: 'APPROVED',
    limit: 50,
    ...(watchedPersonnelId ? { personnelId: watchedPersonnelId } : { personnelId: '__none__' }),
  })
  const credits = creditsData?.data?.items ?? []
  const selectedCredit = credits.find((c: { id: string }) => c.id === watchedCreditId) ?? null

  // فروشگاه‌های فعال
  const { data: suppliersData } = useSupplierList({ limit: 100, isActive: true })
  const suppliers = suppliersData?.data?.items ?? []

  // قراردادهای فروشگاه انتخابی
  const { data: contractsData } = useContractList({
    status: 'ACTIVE',
    limit: 50,
    supplierId: watchedSupplierId,
  })
  const supplierContracts = contractsData?.data?.items ?? []

  const item = introData?.data

  // پر کردن فرم هنگام ویرایش
  useEffect(() => {
    if (!item) return
    setValue('personnelId', item.personnelId)
    setValue('supplierId', item.supplierId)
    setValue('creditRequestId', item.creditRequestId)
    setValue('contractId', item.contractId ?? '')
    setValue('introNumber', item.introNumber)
    setValue('monthlyLimit', Number(item.monthlyLimit ?? 0))
    setValue('expiryDate', item.expiryDate)
    setValue('note', item.note ?? '')
  }, [item, setValue])

  // ریست creditRequest وقتی پرسنل تغییر کند
  useEffect(() => {
    if (introductionId) return
    setValue('creditRequestId', '')
  }, [watchedPersonnelId, introductionId, setValue])

  // پیش‌پر کردن سقف از اعتبار انتخابی
  useEffect(() => {
    if (!selectedCredit || introductionId) return
    setValue('monthlyLimit', Number(selectedCredit.monthlyLimit ?? 0), { shouldValidate: true })
  }, [selectedCredit, introductionId, setValue])

  // انتخاب اولین قرارداد فروشگاه به‌صورت خودکار
  useEffect(() => {
    if (introductionId || !supplierContracts[0]?.id) return
    setValue('contractId', supplierContracts[0].id)
  }, [supplierContracts, introductionId, setValue])

  async function onSubmit(values: IntroductionFormValues) {
    if (introductionId) {
      await updateIntroduction.mutateAsync(values)
      router.push(`/dashboard/introductions/${introductionId}`)
      return
    }
    const result = await createIntroduction.mutateAsync(values)
    router.push(`/dashboard/introductions/${result.data.id}`)
  }

  const isPending = createIntroduction.isPending || updateIntroduction.isPending

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-3xl space-y-6">

      <div className="grid gap-5 rounded-xl border border-border bg-card p-6 sm:grid-cols-2">

        {/* انتخاب پرسنل */}
        <div className="sm:col-span-2 space-y-1.5">
          <Label>پرسنل <span className="text-destructive">*</span></Label>
          <p className="text-xs text-muted-foreground -mt-0.5">پرسنل متقاضی معرفی‌نامه را جستجو کنید</p>
          <PersonnelSelector
            value={watchedPersonnelId}
            onChange={(id) => setValue('personnelId', id, { shouldValidate: true })}
            error={errors.personnelId?.message}
          />
        </div>

        {/* انتخاب اعتبار تأییدشده */}
        <div className="sm:col-span-2 space-y-1.5">
          <Label>اعتبار تأییدشده <span className="text-destructive">*</span></Label>
          <p className="text-xs text-muted-foreground -mt-0.5">اعتبار ماهانه تأییدشده برای این پرسنل</p>
          <Select
            value={watchedCreditId}
            onValueChange={(value) => setValue('creditRequestId', value, { shouldValidate: true })}
            disabled={!watchedPersonnelId || !!introductionId}
          >
            <SelectTrigger className={errors.creditRequestId ? 'border-destructive' : ''}>
              <SelectValue placeholder={watchedPersonnelId ? 'یک اعتبار تأییدشده انتخاب کنید…' : 'ابتدا پرسنل را انتخاب کنید'} />
            </SelectTrigger>
            <SelectContent>
              {credits.length === 0 && watchedPersonnelId && (
                <div className="px-3 py-2 text-sm text-muted-foreground">
                  اعتبار تأییدشده‌ای برای این پرسنل وجود ندارد
                </div>
              )}
              {credits.map((entry: { id: string; monthlyLimit?: string | number; currentDebt?: string | number; remainingInst?: number }) => (
                <SelectItem key={entry.id} value={entry.id}>
                  سقف {formatCurrency(Number(entry.monthlyLimit ?? 0))} — بدهی {formatCurrency(Number(entry.currentDebt ?? 0))}
                  {(entry.remainingInst ?? 0) > 0 ? ` — ${entry.remainingInst} قسط باقی‌مانده` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.creditRequestId?.message} />
        </div>

        {/* نمایش خلاصه اعتبار انتخابی */}
        {selectedCredit && (
          <div className="sm:col-span-2 rounded-lg border border-border bg-muted/40 px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground mb-0.5">سقف ماهانه</div>
              <div className="font-medium text-primary">{formatCurrency(Number(selectedCredit.monthlyLimit ?? 0))}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-0.5">بدهی جاری</div>
              <div className="font-medium text-warning">{formatCurrency(Number(selectedCredit.currentDebt ?? 0))}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-0.5">اقساط باقی‌مانده</div>
              <div className="font-medium">{selectedCredit.remainingInst ?? 0} قسط</div>
            </div>
          </div>
        )}

        {/* انتخاب تأمین‌کننده */}
        <div className="space-y-1.5">
          <Label>تأمین‌کننده (فروشگاه) <span className="text-destructive">*</span></Label>
          <Select
            value={watchedSupplierId}
            onValueChange={(value) => { setValue('supplierId', value, { shouldValidate: true }); setValue('contractId', '') }}
            disabled={!!introductionId}
          >
            <SelectTrigger className={errors.supplierId ? 'border-destructive' : ''}>
              <SelectValue placeholder="فروشگاه مقصد را انتخاب کنید…" />
            </SelectTrigger>
            <SelectContent>
              {suppliers.map((s: { id: string; name: string; code?: string }) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.supplierId?.message} />
        </div>

        {/* قرارداد فروشگاه */}
        <div className="space-y-1.5">
          <Label>قرارداد فروشگاه</Label>
          <Select
            value={watchedSupplierId ? (watchedContractId || '') : ''}
            onValueChange={(value) => setValue('contractId', value)}
            disabled={!watchedSupplierId}
          >
            <SelectTrigger>
              <SelectValue placeholder={watchedSupplierId ? 'قرارداد فعال (اختیاری)' : 'ابتدا فروشگاه را انتخاب کنید'} />
            </SelectTrigger>
            <SelectContent>
              {supplierContracts.length === 0 && watchedSupplierId && (
                <div className="px-3 py-2 text-sm text-muted-foreground">
                  قرارداد فعالی برای این فروشگاه ثبت نشده
                </div>
              )}
              {supplierContracts.map((entry: { id: string; contractNumber?: string; title?: string }) => (
                <SelectItem key={entry.id} value={entry.id}>
                  {entry.contractNumber}{entry.title ? ` — ${entry.title}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* شماره معرفی‌نامه */}
        <div className="space-y-1.5">
          <Label htmlFor="introNumber">شماره معرفی‌نامه <span className="text-destructive">*</span></Label>
          <Input id="introNumber" {...register('introNumber')} placeholder="مثال: ۱۴۰۵/م/۰۰۱" />
          <FieldError message={errors.introNumber?.message} />
        </div>

        {/* سقف ماهانه معرفی‌نامه */}
        <div className="space-y-1.5">
          <Label htmlFor="monthlyLimit">سقف ماهانه کسر از حقوق (ریال) <span className="text-destructive">*</span></Label>
          <p className="text-xs text-muted-foreground -mt-0.5">از اعتبار تأییدشده پیش‌پر می‌شود، قابل تغییر است</p>
          <Input id="monthlyLimit" type="number" min={1} {...register('monthlyLimit', { valueAsNumber: true })} />
          <FieldError message={errors.monthlyLimit?.message} />
        </div>

        {/* تاریخ انقضا */}
        <div className="space-y-1.5">
          <Label>تاریخ انقضا <span className="text-destructive">*</span></Label>
          <JalaliDatePicker
            value={watchedExpiryDate}
            onChange={(value) => setValue('expiryDate', value, { shouldValidate: true })}
            error={!!errors.expiryDate}
          />
          <FieldError message={errors.expiryDate?.message} />
        </div>

        {/* یادداشت */}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="note">یادداشت</Label>
          <Textarea id="note" rows={3} {...register('note')} placeholder="توضیحات تکمیلی..." />
        </div>

      </div>

      <div className="flex items-center justify-end gap-3">
        <Link href={introductionId ? `/dashboard/introductions/${introductionId}` : '/dashboard/introductions'}>
          <Button type="button" variant="outline">انصراف</Button>
        </Link>
        <Button type="submit" disabled={isPending}>
          <KeenIcon icon="check" className="me-1.5" />
          {isPending ? 'در حال ذخیره...' : introductionId ? 'ذخیره تغییرات' : 'ایجاد معرفی‌نامه'}
        </Button>
      </div>

    </form>
  )
}
