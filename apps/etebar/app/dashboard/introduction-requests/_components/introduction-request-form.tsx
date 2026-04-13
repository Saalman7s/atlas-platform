'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-inventory/components/product-form-sheet.tsx
import { useEffect } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import {
  introductionRequestFormSchema,
  introductionRequestPersonnelSchema,
  type IntroductionRequestFormValues,
  type IntroductionRequestPersonnelValues,
} from '@/lib/validations/introduction-request'
import { useCreateIntroductionRequest } from '@/hooks/use-introduction-requests'
import { useCreditList } from '@/hooks/use-credits'
import { useSupplierList } from '@/hooks/use-suppliers'
import { PersonnelSelector } from '@/app/dashboard/credits/_components/personnel-selector'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatCurrency } from '@/lib/utils'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-destructive">{message}</p>
}

// ── فرم برای نقش‌های مدیریتی ────────────────────────────────────
function AdminIntroductionRequestForm() {
  const router = useRouter()
  const create = useCreateIntroductionRequest()

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<IntroductionRequestFormValues>({
    resolver: zodResolver(introductionRequestFormSchema),
    defaultValues: { personnelId: '', supplierId: '', creditRequestId: '', requestNote: '' },
  })

  const watchedPersonnelId = useWatch({ control, name: 'personnelId' })
  const watchedCreditId = useWatch({ control, name: 'creditRequestId' })

  // اعتبارهای تأییدشده این پرسنل
  const { data: creditsData } = useCreditList({
    status: 'APPROVED',
    limit: 50,
    personnelId: watchedPersonnelId || '__none__',
  })
  const credits = creditsData?.data?.items ?? []
  const selectedCredit = credits.find((c: { id: string }) => c.id === watchedCreditId) ?? null

  // ریست credit وقتی پرسنل عوض می‌شود
  useEffect(() => { setValue('creditRequestId', '') }, [watchedPersonnelId, setValue])

  // فروشگاه‌های فعال
  const { data: suppliersData } = useSupplierList({ limit: 100, isActive: true })
  const suppliers = suppliersData?.data?.items ?? []

  async function onSubmit(values: IntroductionRequestFormValues) {
    await create.mutateAsync(values)
    router.push('/dashboard/introduction-requests')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="grid gap-5 rounded-xl border border-border bg-card p-6 sm:grid-cols-2 max-w-3xl mb-5">

        {/* راهنمای فرآیند */}
        <div className="sm:col-span-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          <p className="font-medium text-foreground mb-1">مرحله ۴ فرآیند اعتباری</p>
          <p>
            پس از تأیید سقف اعتبار (مرحله ۳)، پرسنل می‌تواند از فروشگاه‌های طرف قرارداد درخواست معرفی‌نامه بدهد.
            این درخواست پس از بررسی به صدور معرفی‌نامه (مرحله ۵) منجر می‌شود.
          </p>
        </div>

        {/* انتخاب پرسنل */}
        <div className="sm:col-span-2 space-y-1.5">
          <Label>پرسنل <span className="text-destructive">*</span></Label>
          <p className="text-xs text-muted-foreground -mt-0.5">پرسنل متقاضی را انتخاب کنید</p>
          <PersonnelSelector
            value={watchedPersonnelId}
            onChange={(id) => setValue('personnelId', id, { shouldValidate: true })}
            error={errors.personnelId?.message}
          />
        </div>

        {/* انتخاب اعتبار تأییدشده */}
        <div className="sm:col-span-2 space-y-1.5">
          <Label>اعتبار تأییدشده <span className="text-destructive">*</span></Label>
          <p className="text-xs text-muted-foreground -mt-0.5">
            {watchedPersonnelId
              ? credits.length === 0
                ? 'این پرسنل اعتبار تأییدشده‌ای ندارد'
                : 'اعتبار مورد نظر را انتخاب کنید'
              : 'ابتدا پرسنل را انتخاب کنید'}
          </p>
          <Select
            value={watchedCreditId}
            onValueChange={(v) => setValue('creditRequestId', v, { shouldValidate: true })}
            disabled={!watchedPersonnelId || credits.length === 0}
          >
            <SelectTrigger className={errors.creditRequestId ? 'border-destructive' : ''}>
              <SelectValue placeholder="اعتبار تأییدشده را انتخاب کنید…" />
            </SelectTrigger>
            <SelectContent>
              {credits.map((c: { id: string; monthlyLimit: string; currentDebt: string; remainingInst: number }) => (
                <SelectItem key={c.id} value={c.id}>
                  سقف {formatCurrency(Number(c.monthlyLimit))}
                  {Number(c.currentDebt) > 0 ? ` — بدهی ${formatCurrency(Number(c.currentDebt))}` : ''}
                  {c.remainingInst > 0 ? ` — ${c.remainingInst} قسط باقی‌مانده` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.creditRequestId?.message} />
        </div>

        {/* نمایش خلاصه اعتبار */}
        {selectedCredit && (
          <div className="sm:col-span-2 rounded-lg border border-border bg-muted/40 px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3 text-sm">
            <div>
              <div className="text-xs text-muted-foreground mb-0.5">سقف ماهانه</div>
              <div className="font-medium text-primary">{formatCurrency(Number(selectedCredit.monthlyLimit))}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-0.5">بدهی جاری</div>
              <div className="font-medium text-warning">{formatCurrency(Number(selectedCredit.currentDebt))}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-0.5">اقساط باقی‌مانده</div>
              <div className="font-medium">{selectedCredit.remainingInst} قسط</div>
            </div>
          </div>
        )}

        {/* انتخاب فروشگاه */}
        <div className="sm:col-span-2 space-y-1.5">
          <Label>فروشگاه مقصد <span className="text-destructive">*</span></Label>
          <p className="text-xs text-muted-foreground -mt-0.5">فروشگاهی که پرسنل قصد خرید از آن را دارد</p>
          <Select onValueChange={(v) => setValue('supplierId', v, { shouldValidate: true })}>
            <SelectTrigger className={errors.supplierId ? 'border-destructive' : ''}>
              <SelectValue placeholder="فروشگاه را انتخاب کنید…" />
            </SelectTrigger>
            <SelectContent>
              {suppliers.map((s: { id: string; name: string }) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.supplierId?.message} />
        </div>

        {/* توضیحات */}
        <div className="sm:col-span-2 space-y-1.5">
          <Label htmlFor="requestNote">توضیحات (اختیاری)</Label>
          <textarea
            id="requestNote"
            {...register('requestNote')}
            rows={3}
            placeholder="یادداشت یا توضیح درباره این درخواست..."
            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
          />
        </div>

      </div>

      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={() => router.push('/dashboard/introduction-requests')}>
          <KeenIcon icon="arrow-right" className="me-1.5" />انصراف
        </Button>
        <Button type="submit" variant="primary" disabled={create.isPending}>
          {create.isPending
            ? <><span className="animate-spin me-2">⏳</span>در حال ثبت...</>
            : <><KeenIcon icon="send" className="me-1.5" />ثبت درخواست</>}
        </Button>
      </div>
    </form>
  )
}

// ── فرم ساده برای پرسنل ─────────────────────────────────────────
function PersonnelIntroductionRequestForm() {
  const router = useRouter()
  const create = useCreateIntroductionRequest()

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<IntroductionRequestPersonnelValues>({
    resolver: zodResolver(introductionRequestPersonnelSchema),
    defaultValues: { supplierId: '', creditRequestId: '', requestNote: '' },
  })

  // اعتبارهای تأییدشده این پرسنل (از API — personnelId از session)
  const { data: creditsData } = useCreditList({ status: 'APPROVED', limit: 50 })
  const credits = creditsData?.data?.items ?? []

  // فروشگاه‌های فعال
  const { data: suppliersData } = useSupplierList({ limit: 100, isActive: true })
  const suppliers = suppliersData?.data?.items ?? []

  async function onSubmit(values: IntroductionRequestPersonnelValues) {
    await create.mutateAsync(values)
    router.push('/dashboard/introduction-requests')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="grid gap-5 rounded-xl border border-border bg-card p-6 sm:grid-cols-2 max-w-3xl mb-5">

        {/* راهنمای فرآیند */}
        <div className="sm:col-span-2 rounded-xl border border-border bg-muted/30 p-5">
          <p className="text-sm font-medium mb-3">فرآیند درخواست معرفی‌نامه</p>
          <ol className="space-y-2.5 text-sm text-muted-foreground">
            <li className="flex gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">۱</span>
              <span>فروشگاه مورد نظر و اعتبار تأییدشده خود را انتخاب کنید</span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">۲</span>
              <span>پس از بررسی و تأیید اپراتور، معرفی‌نامه صادر می‌شود</span>
            </li>
            <li className="flex gap-2.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">۳</span>
              <span>با معرفی‌نامه به فروشگاه مراجعه کرده و خرید خود را انجام دهید</span>
            </li>
          </ol>
        </div>

        {/* انتخاب اعتبار */}
        <div className="sm:col-span-2 space-y-1.5">
          <Label>اعتبار تأییدشده <span className="text-destructive">*</span></Label>
          {credits.length === 0 ? (
            <p className="text-sm text-destructive">اعتبار تأییدشده‌ای ندارید. ابتدا درخواست تخصیص اعتبار بدهید.</p>
          ) : (
            <Select onValueChange={(v) => setValue('creditRequestId', v, { shouldValidate: true })}>
              <SelectTrigger className={errors.creditRequestId ? 'border-destructive' : ''}>
                <SelectValue placeholder="اعتبار تأییدشده را انتخاب کنید…" />
              </SelectTrigger>
              <SelectContent>
                {credits.map((c: { id: string; monthlyLimit: string }) => (
                  <SelectItem key={c.id} value={c.id}>
                    سقف {formatCurrency(Number(c.monthlyLimit))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <FieldError message={errors.creditRequestId?.message} />
        </div>

        {/* انتخاب فروشگاه */}
        <div className="sm:col-span-2 space-y-1.5">
          <Label>فروشگاه مقصد <span className="text-destructive">*</span></Label>
          <Select onValueChange={(v) => setValue('supplierId', v, { shouldValidate: true })}>
            <SelectTrigger className={errors.supplierId ? 'border-destructive' : ''}>
              <SelectValue placeholder="فروشگاه را انتخاب کنید…" />
            </SelectTrigger>
            <SelectContent>
              {suppliers.map((s: { id: string; name: string }) => (
                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError message={errors.supplierId?.message} />
        </div>

        {/* توضیحات */}
        <div className="sm:col-span-2 space-y-1.5">
          <Label htmlFor="requestNote">توضیحات (اختیاری)</Label>
          <textarea
            id="requestNote"
            {...register('requestNote')}
            rows={3}
            placeholder="مثال: قصد خرید لوازم خانگی دارم..."
            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
          />
          <FieldError message={errors.requestNote?.message} />
        </div>

      </div>

      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={() => router.push('/dashboard/introduction-requests')}>
          <KeenIcon icon="arrow-right" className="me-1.5" />انصراف
        </Button>
        <Button type="submit" variant="primary" disabled={create.isPending || credits.length === 0}>
          {create.isPending
            ? <><span className="animate-spin me-2">⏳</span>در حال ثبت...</>
            : <><KeenIcon icon="send" className="me-1.5" />ثبت درخواست</>}
        </Button>
      </div>
    </form>
  )
}

// ── export اصلی: role-aware ─────────────────────────────────────
export function IntroductionRequestForm() {
  const { data: session, status } = useSession()
  const role = (session?.user as any)?.role ?? ''

  if (status === 'loading') {
    return <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">در حال بارگذاری...</div>
  }

  return FULL_ACCESS_ROLES.includes(role) ? <AdminIntroductionRequestForm /> : <PersonnelIntroductionRequestForm />
}
