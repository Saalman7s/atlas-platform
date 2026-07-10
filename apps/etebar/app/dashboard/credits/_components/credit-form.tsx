'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { creditFormSchema, creditRequestSchema, type CreditFormValues, type CreditRequestValues } from '@/lib/validations/credit'
import { useCreateCredit } from '@/hooks/use-credits'
import { PersonnelSelector } from './personnel-selector'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { useNumberInput } from '@/hooks/use-number-input'
import { INSTALLMENT_OPTIONS } from '@/lib/constants/credit'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

// ── فرم کامل برای نقش‌های مدیریتی ─────────────────────────────
function FullCreditForm() {
  const router = useRouter()
  const createCredit = useCreateCredit()
  const monthlyLimitInput = useNumberInput(0)
  const currentDebtInput = useNumberInput(0)

  const { handleSubmit, setValue, watch, formState: { errors } } = useForm<CreditFormValues>({
    resolver: zodResolver(creditFormSchema),
    defaultValues: { personnelId: '', currentDebt: 0, remainingInst: 0, monthlyLimit: 0, reviewNote: '' },
  })

  const watchedPersonnelId = watch('personnelId')
  const watchedRemainingInst = watch('remainingInst')

  const handleAmountChange = (field: 'monthlyLimit' | 'currentDebt', raw: string) => {
    const input = field === 'monthlyLimit' ? monthlyLimitInput : currentDebtInput
    const num = input.onChange(raw)
    setValue(field, num, { shouldValidate: true })
  }

  const onSubmit = async (data: CreditFormValues) => {
    await createCredit.mutateAsync(data)
    router.push('/dashboard/credits')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="card p-6 mb-5">
        <div className="mb-6">
          <h3 className="font-semibold text-base mb-1">اطلاعات تخصیص اعتبار</h3>
          <p className="text-sm text-muted-foreground">
            سقف اعتبار ماهانه پرسنل را وارد کنید. این مقدار حداکثر مبلغی است که ماهانه از حقوق کارمند کسر می‌شود.
          </p>
        </div>

        <div className="space-y-5 max-w-xl">
          <div className="space-y-1.5">
            <Label>پرسنل <span className="text-destructive">*</span></Label>
            <PersonnelSelector
              value={watchedPersonnelId}
              onChange={(id) => setValue('personnelId', id, { shouldValidate: true })}
              error={errors.personnelId?.message}
            />
          </div>

          <div className="space-y-1.5">
            <Label>سقف ماهانه (ریال) <span className="text-destructive">*</span></Label>
            <p className="text-xs text-muted-foreground -mt-0.5">حداکثر مبلغی که ماهانه از حقوق کارمند کسر می‌شود</p>
            <Input
              value={monthlyLimitInput.display}
              onChange={(e) => handleAmountChange('monthlyLimit', e.target.value)}
              placeholder="مثال: ۵,۰۰۰,۰۰۰"
              dir="ltr"
              className={errors.monthlyLimit ? 'border-destructive' : ''}
            />
            {errors.monthlyLimit && <p className="text-destructive text-xs">{errors.monthlyLimit.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>بدهی جاری (ریال)</Label>
              <p className="text-xs text-muted-foreground -mt-0.5">مبلغ بدهی فعلی کارمند به تأمین‌کنندگان طرف قرارداد</p>
              <Input
                value={currentDebtInput.display}
                onChange={(e) => handleAmountChange('currentDebt', e.target.value)}
                placeholder="۰"
                dir="ltr"
              />
            </div>
            <div className="space-y-1.5">
              <Label>تعداد اقساط باقی‌مانده</Label>
              <p className="text-xs text-muted-foreground -mt-0.5">تعداد اقساط بدهی قبلی که هنوز پرداخت نشده</p>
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
            <Label>یادداشت (اختیاری)</Label>
            <textarea
              onChange={(e) => setValue('reviewNote', e.target.value)}
              rows={3}
              placeholder="توضیحات یا نکات مربوط به این درخواست..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
            />
          </div>
        </div>
      </div>

      <div className="card p-5 flex items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={() => router.push('/dashboard/credits')}>
          <KeenIcon icon="arrow-right" className="me-1.5" />انصراف
        </Button>
        <Button type="submit" variant="primary" disabled={createCredit.isPending}>
          {createCredit.isPending
            ? <><span className="animate-spin me-2">⏳</span>در حال ثبت...</>
            : <><KeenIcon icon="check" className="me-1.5" />ثبت اعتبار</>}
        </Button>
      </div>
    </form>
  )
}

// ── فرم درخواست برای پرسنل ─────────────────────────────────────
function RequestCreditForm() {
  const router = useRouter()
  const createCredit = useCreateCredit()
  const requestedAmountInput = useNumberInput(0)

  const { handleSubmit, register, setValue, formState: { errors } } = useForm<CreditRequestValues>({
    resolver: zodResolver(creditRequestSchema),
    defaultValues: { reviewNote: '' },
  })

  const onSubmit = async (data: CreditRequestValues) => {
    await createCredit.mutateAsync(data as any)
    router.push('/dashboard/credits')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="card p-6 mb-5">
        <div className="mb-6">
          <h3 className="font-semibold text-base mb-1">درخواست تخصیص اعتبار</h3>
          <p className="text-sm text-muted-foreground">
            درخواست خود را ثبت کنید تا کارشناس اطلاعات مالی را تکمیل و مدیریت تأیید نهایی را انجام دهد.
          </p>
        </div>

        {/* راهنمای فرآیند */}
        <div className="mb-6 rounded-xl border border-border bg-muted/30 p-5 max-w-xl">
          <p className="text-sm font-medium mb-3">فرآیند تخصیص اعتبار</p>
          <ol className="space-y-2.5 text-sm text-muted-foreground">
            <li className="flex gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">۱</span>
              <span>شما این درخواست را ثبت می‌کنید</span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">۲</span>
              <span>کارشناس مالی، بدهی جاری و اقساط باقی‌مانده را از سوابق شما تکمیل می‌کند</span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">۳</span>
              <span>مدیریت سقف ماهانه کسر از حقوق را تعیین و تأیید می‌کند</span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">۴</span>
              <span>پس از تأیید، می‌توانید از فروشگاه‌های طرف قرارداد درخواست معرفی‌نامه بدهید</span>
            </li>
          </ol>
        </div>

        <div className="space-y-4 max-w-xl">
          <div className="space-y-1.5">
            <Label htmlFor="requestedAmount">مبلغ درخواستی (ریال، اختیاری)</Label>
            <p className="text-xs text-muted-foreground -mt-0.5">مبلغی که پیشنهاد می‌دهید — کارشناس مالی سقف نهایی را بر همین اساس تعیین می‌کند</p>
            <Input
              id="requestedAmount"
              value={requestedAmountInput.display}
              onChange={(e) => {
                const num = requestedAmountInput.onChange(e.target.value)
                setValue('requestedAmount', num || undefined)
              }}
              placeholder="مثال: ۵,۰۰۰,۰۰۰"
              dir="ltr"
              className="text-left"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reviewNote">توضیحات (اختیاری)</Label>
            <p className="text-xs text-muted-foreground -mt-0.5">در صورت نیاز، دلیل یا نکات خاص درخواست خود را بنویسید</p>
            <textarea
              id="reviewNote"
              {...register('reviewNote')}
              rows={3}
              placeholder="مثال: نیاز به خرید لوازم خانگی دارم..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
            />
            {errors.reviewNote && <p className="text-destructive text-xs">{errors.reviewNote.message}</p>}
          </div>
        </div>
      </div>

      <div className="card p-5 flex items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={() => router.push('/dashboard/credits')}>
          <KeenIcon icon="arrow-right" className="me-1.5" />انصراف
        </Button>
        <Button type="submit" variant="primary" disabled={createCredit.isPending}>
          {createCredit.isPending
            ? <><span className="animate-spin me-2">⏳</span>در حال ثبت...</>
            : <><KeenIcon icon="send" className="me-1.5" />ثبت درخواست</>}
        </Button>
      </div>
    </form>
  )
}

// ── export اصلی: role-aware ────────────────────────────────────
export function CreditForm() {
  const { data: session, status } = useSession()
  const role = (session?.user as any)?.role ?? ''

  if (status === 'loading') {
    return <div className="card p-8 text-center text-muted-foreground">در حال بارگذاری...</div>
  }

  return FULL_ACCESS_ROLES.includes(role) ? <FullCreditForm /> : <RequestCreditForm />
}
