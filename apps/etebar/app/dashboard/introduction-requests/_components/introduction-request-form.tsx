'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-inventory/components/product-form-sheet.tsx
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import {
  purchaseRequestFormSchema,
  purchaseRequestPersonnelSchema,
  type PurchaseRequestFormValues,
  type PurchaseRequestPersonnelValues,
} from '@/lib/validations/introduction-request'
import { useCreatePurchaseRequest } from '@/hooks/use-purchase-requests'
import { useSupplierList } from '@/hooks/use-suppliers'
import { PersonnelSelector } from '@/app/dashboard/credits/_components/personnel-selector'
import { Badge } from '@/components/ui/badge'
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

// ── فرم مدیریتی ─────────────────────────────────────────────────
function AdminPurchaseRequestForm() {
  const router = useRouter()
  const create = useCreatePurchaseRequest()
  const [personnelCredit, setPersonnelCredit] = useState<{
    monthlyLimit: number
    availableCredit: number
    loading: boolean
  } | null>(null)

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<PurchaseRequestFormValues>({
    resolver: zodResolver(purchaseRequestFormSchema),
    defaultValues: { personnelId: '', supplierId: '', requestNote: '' },
  })

  const watchedPersonnelId = useWatch({ control, name: 'personnelId' })

  // دریافت اعتبار باقیمانده پرسنل
  useEffect(() => {
    if (!watchedPersonnelId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resets state when dependency clears (data fetching effect)
      setPersonnelCredit(null)
      return
    }
    
    setPersonnelCredit({ monthlyLimit: 0, availableCredit: 0, loading: true })
    
    fetch(`/api/personnel/${watchedPersonnelId}/credit-summary`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setPersonnelCredit({
            monthlyLimit: data.data.monthlyLimit,
            availableCredit: data.data.availableCredit,
            loading: false
          })
        }
      })
      .catch(() => setPersonnelCredit({ monthlyLimit: 0, availableCredit: 0, loading: false }))
  }, [watchedPersonnelId])

  const { data: suppliersData } = useSupplierList({ limit: 100, isActive: true })
  const suppliers = suppliersData?.data?.items ?? []

  async function onSubmit(values: PurchaseRequestFormValues) {
    await create.mutateAsync(values)
    router.push('/dashboard/purchase-requests')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="grid gap-5 rounded-xl border border-border bg-card p-6 sm:grid-cols-2 max-w-3xl mb-5">

        <div className="sm:col-span-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          <p className="font-medium text-foreground mb-1">درخواست خرید اعتباری</p>
          <p>
            پس از ثبت درخواست، فروشگاه مبلغ و تعداد اقساط را تعیین می‌کند. سپس پرسنل خرید را تأیید کرده و پس از تحویل کالا، اقساط ماهانه کسر می‌گردد.
          </p>
        </div>

        <div className="sm:col-span-2 space-y-1.5">
          <Label>پرسنل <span className="text-destructive">*</span></Label>
          <PersonnelSelector
            value={watchedPersonnelId}
            onChange={(id) => setValue('personnelId', id, { shouldValidate: true })}
            error={errors.personnelId?.message}
          />
        </div>

        {watchedPersonnelId && personnelCredit && (
          <div className="sm:col-span-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-foreground">وضعیت اعتبار</span>
              {personnelCredit.loading && (
                <span className="text-xs text-muted-foreground">در حال بارگذاری...</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-muted-foreground mb-0.5">سقف ماهانه</div>
                <div className="font-medium">{formatCurrency(personnelCredit.monthlyLimit)}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-0.5">اعتبار باقیمانده</div>
                <div className="flex items-center gap-2">
                  <span className={`font-medium ${personnelCredit.availableCredit > 0 ? 'text-success' : 'text-destructive'}`}>
                    {formatCurrency(personnelCredit.availableCredit)}
                  </span>
                  {personnelCredit.availableCredit <= 0 && (
                    <Badge variant="destructive" className="text-xs">اعتبار کافی نیست</Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="sm:col-span-2 space-y-1.5">
          <Label>فروشگاه <span className="text-destructive">*</span></Label>
          <Select
            value={control._formValues.supplierId}
            onValueChange={(v) => setValue('supplierId', v, { shouldValidate: true })}
          >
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
        <Button type="button" variant="outline" onClick={() => router.push('/dashboard/purchase-requests')}>
          <KeenIcon icon="arrow-right" className="me-1.5" />انصراف
        </Button>
        <Button type="submit" variant="primary" disabled={create.isPending || (personnelCredit ? personnelCredit.availableCredit <= 0 : false)}>
          {create.isPending
            ? <><span className="animate-spin me-2">⏳</span>در حال ثبت...</>
            : <><KeenIcon icon="send" className="me-1.5" />ثبت درخواست</>}
        </Button>
      </div>
    </form>
  )
}

// ── فرم پرسنل ─────────────────────────────────────────────────
function PersonnelPurchaseRequestForm() {
  const router = useRouter()
  const { data: session } = useSession()
  const create = useCreatePurchaseRequest()
  const [personnelCredit, setPersonnelCredit] = useState<{
    monthlyLimit: number
    availableCredit: number
    personnelId: string
    loading: boolean
  } | null>(null)

  const { register, handleSubmit, setValue, control, formState: { errors } } = useForm<PurchaseRequestPersonnelValues>({
    resolver: zodResolver(purchaseRequestPersonnelSchema),
    defaultValues: { supplierId: '', requestNote: '' },
  })

  // دریافت اعتبار باقیمانده پرسنل از session
  useEffect(() => {
    const userEmail = (session?.user as any)?.email
    const userPhone = (session?.user as any)?.phone
    
    if (!userEmail && !userPhone) return

    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
    setPersonnelCredit({ monthlyLimit: 0, availableCredit: 0, personnelId: '', loading: true })
    
    fetch(`/api/personnel/me/credit-summary`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setPersonnelCredit({
            monthlyLimit: data.data.monthlyLimit,
            availableCredit: data.data.availableCredit,
            personnelId: data.data.personnelId,
            loading: false
          })
        }
      })
      .catch(() => setPersonnelCredit({ monthlyLimit: 0, availableCredit: 0, personnelId: '', loading: false }))
  }, [session])

  const { data: suppliersData } = useSupplierList({ limit: 100, isActive: true })
  const suppliers = suppliersData?.data?.items ?? []

  async function onSubmit(values: PurchaseRequestPersonnelValues) {
    if (!personnelCredit?.personnelId) {
      alert('اطلاعات پرسنلی شما یافت نشد. لطفاً با مدیر سامانه تماس بگیرید.')
      return
    }
    
    await create.mutateAsync({ ...values, personnelId: personnelCredit.personnelId })
    router.push('/dashboard/purchase-requests')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="grid gap-5 rounded-xl border border-border bg-card p-6 sm:grid-cols-2 max-w-3xl mb-5">

        <div className="sm:col-span-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          <p className="font-medium text-foreground mb-1">درخواست خرید اعتباری</p>
          <p>
            پس از ثبت درخواست، فروشگاه مبلغ و تعداد اقساط را تعیین می‌کند. سپس شما خرید را تأیید کرده و پس از تحویل کالا، اقساط ماهانه از اعتبار شما کسر می‌گردد.
          </p>
        </div>

        {personnelCredit && (
          <div className="sm:col-span-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-foreground">وضعیت اعتبار شما</span>
              {personnelCredit.loading && (
                <span className="text-xs text-muted-foreground">در حال بارگذاری...</span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-muted-foreground mb-0.5">سقف ماهانه</div>
                <div className="font-medium">{formatCurrency(personnelCredit.monthlyLimit)}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-0.5">اعتبار باقیمانده</div>
                <div className="flex items-center gap-2">
                  <span className={`font-medium ${personnelCredit.availableCredit > 0 ? 'text-success' : 'text-destructive'}`}>
                    {formatCurrency(personnelCredit.availableCredit)}
                  </span>
                  {personnelCredit.availableCredit <= 0 && (
                    <Badge variant="destructive" className="text-xs">اعتبار کافی نیست</Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="sm:col-span-2 space-y-1.5">
          <Label>فروشگاه <span className="text-destructive">*</span></Label>
          <Select
            value={control._formValues.supplierId}
            onValueChange={(v) => setValue('supplierId', v, { shouldValidate: true })}
          >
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
        <Button type="button" variant="outline" onClick={() => router.push('/dashboard/purchase-requests')}>
          <KeenIcon icon="arrow-right" className="me-1.5" />انصراف
        </Button>
        <Button type="submit" variant="primary" disabled={create.isPending || (personnelCredit ? personnelCredit.availableCredit <= 0 : false)}>
          {create.isPending
            ? <><span className="animate-spin me-2">⏳</span>در حال ثبت...</>
            : <><KeenIcon icon="send" className="me-1.5" />ثبت درخواست</>}
        </Button>
      </div>
    </form>
  )
}

export function PurchaseRequestForm() {
  const { data: session, status } = useSession()
  const role = (session?.user as any)?.role ?? ''

  if (status === 'loading') {
    return <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">در حال بارگذاری...</div>
  }

  return FULL_ACCESS_ROLES.includes(role) ? <AdminPurchaseRequestForm /> : <PersonnelPurchaseRequestForm />
}

export { PurchaseRequestForm as IntroductionRequestForm }
