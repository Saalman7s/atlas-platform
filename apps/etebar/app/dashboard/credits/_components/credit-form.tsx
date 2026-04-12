'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { CheckCircle, User, CreditCard, ClipboardCheck } from 'lucide-react'
import { creditFormSchema, CreditFormValues } from '@/lib/validations/credit'
import { useCreateCredit } from '@/hooks/use-credits'
import { useSupplierList } from '@/hooks/use-suppliers'
import { PersonnelSelector } from './personnel-selector'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import {
  Stepper, StepperNav, StepperItem, StepperTrigger,
  StepperIndicator, StepperSeparator, StepperTitle, StepperContent,
} from '@/components/ui/stepper'
import { formatNumber } from '@/lib/utils/format'
import { INSTALLMENT_OPTIONS, creditStatusLabels } from '@/lib/constants/credit'
import { cn } from '@/lib/utils'

const STEPS = [
  { step: 1, title: 'انتخاب پرسنل', icon: User },
  { step: 2, title: 'اطلاعات اعتبار', icon: CreditCard },
  { step: 3, title: 'تأیید و ثبت', icon: ClipboardCheck },
]

interface PersonnelInfo {
  id: string
  firstName: string
  lastName: string
  nationalCode: string
  personnelCode: string
  department: string | null
  monthlyLimit: number
  currentDebt: number
  bankName?: string | null
  bankAccount?: string | null
}

export function CreditForm() {
  const router = useRouter()
  const createCredit = useCreateCredit()
  const [activeStep, setActiveStep] = useState(1)
  const [selectedPersonnel, setSelectedPersonnel] = useState<PersonnelInfo | null>(null)
  const [displayMonthlyLimit, setDisplayMonthlyLimit] = useState('')
  const [displayCurrentDebt, setDisplayCurrentDebt] = useState('')

  const { data: suppliersData } = useSupplierList({ limit: 100, isActive: true })
  const suppliers = suppliersData?.data?.items ?? []

  const { register, handleSubmit, setValue, watch, trigger, formState: { errors } } = useForm<CreditFormValues>({
    resolver: zodResolver(creditFormSchema),
    defaultValues: {
      personnelId: '',
      supplierId: '',
      currentDebt: 0,
      remainingInst: 0,
      monthlyLimit: 0,
      reviewNote: '',
    },
  })

  const watchedPersonnelId = watch('personnelId')
  const watchedSupplierId = watch('supplierId')
  const watchedMonthlyLimit = watch('monthlyLimit')
  const watchedCurrentDebt = watch('currentDebt')
  const watchedRemainingInst = watch('remainingInst')
  const watchedReviewNote = watch('reviewNote')

  useEffect(() => {
    if (watchedPersonnelId) {
      fetch(`/api/personnel/${watchedPersonnelId}`)
        .then(r => r.json())
        .then(d => {
          if (d?.data) setSelectedPersonnel(d.data)
        })
        .catch(() => {})
    } else {
      setSelectedPersonnel(null)
    }
  }, [watchedPersonnelId])

  const handleAmountChange = (field: 'monthlyLimit' | 'currentDebt', raw: string) => {
    const num = parseInt(raw.replace(/[^0-9]/g, '')) || 0
    setValue(field, num, { shouldValidate: true })
    if (field === 'monthlyLimit') setDisplayMonthlyLimit(num > 0 ? formatNumber(num) : '')
    else setDisplayCurrentDebt(num > 0 ? formatNumber(num) : '')
  }

  const goNext = async () => {
    let valid = false
    if (activeStep === 1) valid = await trigger('personnelId')
    else if (activeStep === 2) valid = await trigger(['supplierId', 'monthlyLimit'])
    if (valid) setActiveStep(s => Math.min(s + 1, 3))
  }

  const onSubmit = async (data: CreditFormValues) => {
    await createCredit.mutateAsync(data)
    router.push('/dashboard/credits')
  }

  const selectedSupplier = suppliers.find((s: any) => s.id === watchedSupplierId)

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="card p-6 mb-5">
        <Stepper value={activeStep} onValueChange={setActiveStep}>
          <StepperNav className="mb-8">
            {STEPS.map(({ step, title, icon: Icon }, idx) => (
              <StepperItem key={step} step={step} completed={activeStep > step}>
                <StepperTrigger asChild>
                  <div className={cn(
                    'flex items-center gap-2.5 px-3 py-2 rounded-full text-sm font-medium transition-colors cursor-default',
                    activeStep === step ? 'bg-primary/10 text-primary' : activeStep > step ? 'text-success' : 'text-muted-foreground',
                  )}>
                    <StepperIndicator className={cn(
                      'size-7 text-xs font-bold',
                      activeStep > step ? 'bg-success text-success-foreground' : activeStep === step ? 'bg-primary text-primary-foreground' : '',
                    )}>
                      {activeStep > step ? <CheckCircle className="size-4" /> : <Icon className="size-4" />}
                    </StepperIndicator>
                    <StepperTitle className={cn('hidden sm:block', activeStep === step && 'font-semibold')}>{title}</StepperTitle>
                  </div>
                </StepperTrigger>
                {idx < STEPS.length - 1 && <StepperSeparator />}
              </StepperItem>
            ))}
          </StepperNav>

          {/* مرحله ۱: انتخاب پرسنل */}
          <StepperContent value={1}>
            <div className="space-y-5 max-w-xl">
              <div>
                <h3 className="font-semibold text-base mb-1">انتخاب پرسنل</h3>
                <p className="text-sm text-muted-foreground">پرسنل متقاضی اعتبار را جستجو و انتخاب کنید</p>
              </div>
              <div className="space-y-1.5">
                <Label>پرسنل <span className="text-destructive">*</span></Label>
                <PersonnelSelector
                  value={watchedPersonnelId}
                  onChange={(id) => setValue('personnelId', id, { shouldValidate: true })}
                  error={errors.personnelId?.message}
                />
              </div>

              {selectedPersonnel && (
                <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                  <h4 className="text-sm font-semibold text-muted-foreground">اطلاعات مالی پرسنل</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">سقف ماهانه:</span>
                      <span className="font-semibold ms-2">{formatNumber(selectedPersonnel.monthlyLimit)} ریال</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">بدهی جاری:</span>
                      <span className="font-semibold ms-2 text-warning">{formatNumber(selectedPersonnel.currentDebt)} ریال</span>
                    </div>
                    {selectedPersonnel.bankName && (
                      <div>
                        <span className="text-muted-foreground">بانک:</span>
                        <span className="font-semibold ms-2">{selectedPersonnel.bankName}</span>
                      </div>
                    )}
                    {selectedPersonnel.bankAccount && (
                      <div>
                        <span className="text-muted-foreground">شماره حساب:</span>
                        <span className="font-mono text-xs ms-2">{selectedPersonnel.bankAccount}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </StepperContent>

          {/* مرحله ۲: اطلاعات اعتبار */}
          <StepperContent value={2}>
            <div className="space-y-5 max-w-xl">
              <div>
                <h3 className="font-semibold text-base mb-1">اطلاعات اعتبار</h3>
                <p className="text-sm text-muted-foreground">مشخصات اعتبار درخواستی را وارد کنید</p>
              </div>

              <div className="space-y-1.5">
                <Label>تأمین‌کننده <span className="text-destructive">*</span></Label>
                <Select value={watchedSupplierId} onValueChange={(v) => setValue('supplierId', v, { shouldValidate: true })}>
                  <SelectTrigger className={errors.supplierId ? 'border-destructive' : ''}>
                    <SelectValue placeholder="انتخاب تأمین‌کننده..." />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((s: any) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.supplierId && <p className="text-destructive text-xs">{errors.supplierId.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>سقف ماهانه (ریال) <span className="text-destructive">*</span></Label>
                  <Input
                    value={displayMonthlyLimit}
                    onChange={(e) => handleAmountChange('monthlyLimit', e.target.value)}
                    placeholder="مثال: ۵,۰۰۰,۰۰۰"
                    dir="ltr"
                    className={errors.monthlyLimit ? 'border-destructive' : ''}
                  />
                  {errors.monthlyLimit && <p className="text-destructive text-xs">{errors.monthlyLimit.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label>بدهی جاری (ریال)</Label>
                  <Input
                    value={displayCurrentDebt}
                    onChange={(e) => handleAmountChange('currentDebt', e.target.value)}
                    placeholder="۰"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>تعداد اقساط باقی‌مانده</Label>
                  <Select
                    value={String(watchedRemainingInst)}
                    onValueChange={(v) => setValue('remainingInst', parseInt(v))}
                  >
                    <SelectTrigger><SelectValue placeholder="انتخاب..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">بدون قسط</SelectItem>
                      {INSTALLMENT_OPTIONS.map(n => (
                        <SelectItem key={n} value={String(n)}>{n} قسط</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>یادداشت بررسی (اختیاری)</Label>
                <textarea
                  {...register('reviewNote')}
                  rows={3}
                  placeholder="توضیحات یا نکات مربوط به این درخواست..."
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                />
              </div>
            </div>
          </StepperContent>

          {/* مرحله ۳: تأیید */}
          <StepperContent value={3}>
            <div className="space-y-5 max-w-xl">
              <div>
                <h3 className="font-semibold text-base mb-1">تأیید و ثبت درخواست</h3>
                <p className="text-sm text-muted-foreground">اطلاعات زیر را بررسی کنید و درخواست را ثبت نمایید</p>
              </div>

              <div className="rounded-xl border border-border divide-y divide-border">
                <div className="px-5 py-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">پرسنل</span>
                  <span className="text-sm font-semibold">
                    {selectedPersonnel ? `${selectedPersonnel.firstName} ${selectedPersonnel.lastName}` : '—'}
                  </span>
                </div>
                <div className="px-5 py-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">کد پرسنلی</span>
                  <span className="text-sm font-mono">{selectedPersonnel?.personnelCode ?? '—'}</span>
                </div>
                <div className="px-5 py-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">تأمین‌کننده</span>
                  <span className="text-sm font-semibold">{selectedSupplier?.name ?? '—'}</span>
                </div>
                <div className="px-5 py-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">سقف ماهانه</span>
                  <span className="text-sm font-semibold text-primary">{formatNumber(watchedMonthlyLimit)} ریال</span>
                </div>
                <div className="px-5 py-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">بدهی جاری</span>
                  <span className="text-sm font-semibold text-warning">{formatNumber(watchedCurrentDebt)} ریال</span>
                </div>
                {watchedRemainingInst > 0 && (
                  <div className="px-5 py-3 flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">اقساط باقی‌مانده</span>
                    <span className="text-sm font-semibold">{watchedRemainingInst} قسط</span>
                  </div>
                )}
                <div className="px-5 py-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">وضعیت اولیه</span>
                  <Badge variant="warning">{creditStatusLabels['PENDING']}</Badge>
                </div>
                {watchedReviewNote && (
                  <div className="px-5 py-3">
                    <span className="text-sm text-muted-foreground block mb-1">یادداشت</span>
                    <span className="text-sm">{watchedReviewNote}</span>
                  </div>
                )}
              </div>
            </div>
          </StepperContent>
        </Stepper>
      </div>

      {/* دکمه‌های ناوبری */}
      <div className="card p-5 flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (activeStep === 1) router.push('/dashboard/credits')
            else setActiveStep(s => s - 1)
          }}
        >
          <KeenIcon icon="arrow-right" className="me-1.5" />
          {activeStep === 1 ? 'انصراف' : 'مرحله قبل'}
        </Button>

        {activeStep < 3 ? (
          <Button type="button" variant="primary" onClick={goNext}>
            مرحله بعد
            <KeenIcon icon="arrow-left" className="ms-1.5" />
          </Button>
        ) : (
          <Button type="submit" variant="primary" disabled={createCredit.isPending}>
            {createCredit.isPending ? (
              <><span className="animate-spin me-2">⏳</span>در حال ثبت...</>
            ) : (
              <><KeenIcon icon="check" className="me-1.5" />ثبت درخواست</>
            )}
          </Button>
        )}
      </div>
    </form>
  )
}
