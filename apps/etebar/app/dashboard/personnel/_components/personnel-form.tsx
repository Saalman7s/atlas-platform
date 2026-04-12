'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { personnelFormSchema, type PersonnelFormValues } from '@/lib/validations/personnel'
import { Input } from '@/components/ui/input'
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import {
  genderLabels,
  employmentTypeLabels,
  iranProvinces,
  iranBanks,
  departments,
} from '@/lib/constants/personnel'

interface PersonnelFormProps {
  defaultValues?: Partial<PersonnelFormValues>
  onSubmit: (data: PersonnelFormValues) => Promise<void>
  isLoading?: boolean
  submitLabel?: string
}

type TabKey = 'personal' | 'job' | 'financial' | 'address'
const tabs: { key: TabKey; label: string; icon: string }[] = [
  { key: 'personal', label: 'اطلاعات شخصی', icon: 'user' },
  { key: 'job', label: 'اطلاعات شغلی', icon: 'briefcase' },
  { key: 'financial', label: 'اطلاعات مالی', icon: 'wallet' },
  { key: 'address', label: 'آدرس', icon: 'geolocation' },
]

export function PersonnelForm({ defaultValues, onSubmit, isLoading = false, submitLabel = 'ثبت' }: PersonnelFormProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('personal')

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PersonnelFormValues>({
    resolver: zodResolver(personnelFormSchema) as any,
    defaultValues: {
      gender: 'MALE',
      employmentType: 'PERMANENT',
      status: 'ACTIVE',
      maxCreditAmount: 0,
      ...defaultValues,
    },
  })

  function FieldError({ name }: { name: keyof PersonnelFormValues }) {
    const msg = errors[name]?.message as string | undefined
    if (!msg) return null
    return <p className="text-destructive text-xs mt-1">{msg}</p>
  }

  return (
    <form onSubmit={handleSubmit(onSubmit as any)} noValidate>
      {/* Tabs */}
      <div className="flex gap-1 border-b border-border mb-6 overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <KeenIcon icon={tab.icon} className="text-sm" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Personal */}
      {activeTab === 'personal' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="personnelCode">کد پرسنلی <span className="text-destructive">*</span></Label>
            <Input id="personnelCode" {...register('personnelCode')} dir="ltr" className="mt-1" />
            <FieldError name="personnelCode" />
          </div>
          <div>
            <Label htmlFor="nationalCode">کد ملی <span className="text-destructive">*</span></Label>
            <Input id="nationalCode" {...register('nationalCode')} dir="ltr" maxLength={10} className="mt-1" />
            <FieldError name="nationalCode" />
          </div>
          <div>
            <Label htmlFor="firstName">نام <span className="text-destructive">*</span></Label>
            <Input id="firstName" {...register('firstName')} className="mt-1" />
            <FieldError name="firstName" />
          </div>
          <div>
            <Label htmlFor="lastName">نام خانوادگی <span className="text-destructive">*</span></Label>
            <Input id="lastName" {...register('lastName')} className="mt-1" />
            <FieldError name="lastName" />
          </div>
          <div>
            <Label htmlFor="fatherName">نام پدر</Label>
            <Input id="fatherName" {...register('fatherName')} className="mt-1" />
            <FieldError name="fatherName" />
          </div>
          <div>
            <Label htmlFor="birthDate">تاریخ تولد</Label>
            <JalaliDatePicker value={watch('birthDate') ?? ''} onChange={(v) => setValue('birthDate', v, { shouldValidate: true })} error={!!errors.birthDate} className="mt-1" />
            <FieldError name="birthDate" />
          </div>
          <div>
            <Label htmlFor="gender">جنسیت <span className="text-destructive">*</span></Label>
            <select id="gender" {...register('gender')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              {Object.entries(genderLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <FieldError name="gender" />
          </div>
          <div>
            <Label htmlFor="mobile">موبایل <span className="text-destructive">*</span></Label>
            <Input id="mobile" {...register('mobile')} dir="ltr" placeholder="09xxxxxxxxx" maxLength={11} className="mt-1" />
            <FieldError name="mobile" />
          </div>
          <div>
            <Label htmlFor="phone">تلفن ثابت</Label>
            <Input id="phone" {...register('phone')} dir="ltr" className="mt-1" />
            <FieldError name="phone" />
          </div>
          <div>
            <Label htmlFor="email">ایمیل</Label>
            <Input id="email" type="email" {...register('email')} dir="ltr" className="mt-1" />
            <FieldError name="email" />
          </div>
        </div>
      )}

      {/* Tab: Job */}
      {activeTab === 'job' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="department">واحد سازمانی</Label>
            <select id="department" {...register('department')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">انتخاب کنید</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <FieldError name="department" />
          </div>
          <div>
            <Label htmlFor="position">سمت</Label>
            <Input id="position" {...register('position')} className="mt-1" />
            <FieldError name="position" />
          </div>
          <div>
            <Label htmlFor="employmentType">نوع استخدام <span className="text-destructive">*</span></Label>
            <select id="employmentType" {...register('employmentType')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              {Object.entries(employmentTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <FieldError name="employmentType" />
          </div>
          <div>
            <Label htmlFor="employmentDate">تاریخ استخدام</Label>
            <JalaliDatePicker value={watch('employmentDate') ?? ''} onChange={(v) => setValue('employmentDate', v, { shouldValidate: true })} error={!!errors.employmentDate} className="mt-1" />
            <FieldError name="employmentDate" />
          </div>
          <div>
            <Label htmlFor="status">وضعیت</Label>
            <select id="status" {...register('status')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="ACTIVE">فعال</option>
              <option value="INACTIVE">غیرفعال</option>
              <option value="SUSPENDED">تعلیق</option>
              <option value="RETIRED">بازنشسته</option>
            </select>
            <FieldError name="status" />
          </div>
        </div>
      )}

      {/* Tab: Financial */}
      {activeTab === 'financial' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="bankName">نام بانک</Label>
            <select id="bankName" {...register('bankName')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">انتخاب کنید</option>
              {iranBanks.map(b => <option key={b} value={b}>بانک {b}</option>)}
            </select>
            <FieldError name="bankName" />
          </div>
          <div>
            <Label htmlFor="bankAccount">شماره حساب</Label>
            <Input id="bankAccount" {...register('bankAccount')} dir="ltr" className="mt-1" />
            <FieldError name="bankAccount" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="shebaNumber">شماره شبا</Label>
            <Input id="shebaNumber" {...register('shebaNumber')} dir="ltr" placeholder="IR000000000000000000000000" maxLength={26} className="mt-1" />
            <FieldError name="shebaNumber" />
          </div>
          <div>
            <Label htmlFor="maxCreditAmount">سقف اعتبار (ریال)</Label>
            <Input id="maxCreditAmount" type="number" min={0} {...register('maxCreditAmount', { valueAsNumber: true })} dir="ltr" className="mt-1" />
            <FieldError name="maxCreditAmount" />
          </div>
        </div>
      )}

      {/* Tab: Address */}
      {activeTab === 'address' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="province">استان</Label>
            <select id="province" {...register('province')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">انتخاب کنید</option>
              {iranProvinces.map((p, i) => <option key={i} value={p}>{p}</option>)}
            </select>
            <FieldError name="province" />
          </div>
          <div>
            <Label htmlFor="city">شهر</Label>
            <Input id="city" {...register('city')} className="mt-1" />
            <FieldError name="city" />
          </div>
          <div>
            <Label htmlFor="postalCode">کد پستی</Label>
            <Input id="postalCode" {...register('postalCode')} dir="ltr" maxLength={10} className="mt-1" />
            <FieldError name="postalCode" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="address">آدرس</Label>
            <textarea
              id="address"
              {...register('address')}
              rows={3}
              className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <FieldError name="address" />
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex items-center justify-between mt-8 pt-5 border-t border-border">
        <div className="flex gap-2">
          {activeTab !== 'personal' && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const idx = tabs.findIndex(t => t.key === activeTab)
                if (idx > 0) setActiveTab(tabs[idx - 1].key)
              }}
            >
              <KeenIcon icon="arrow-right" className="me-2 text-sm" />
              قبلی
            </Button>
          )}
          {activeTab !== 'address' && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const idx = tabs.findIndex(t => t.key === activeTab)
                if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1].key)
              }}
            >
              بعدی
              <KeenIcon icon="arrow-left" className="ms-2 text-sm" />
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            انصراف
          </Button>
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? (
              <>
                <KeenIcon icon="loading" className="me-2 text-sm animate-spin" />
                در حال ثبت...
              </>
            ) : (
              <>
                <KeenIcon icon="check" className="me-2 text-sm" />
                {submitLabel}
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}
