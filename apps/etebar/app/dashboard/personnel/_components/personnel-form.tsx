'use client'

import { useState, useEffect } from 'react'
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
  const [cities, setCities] = useState<string[]>([])
  const [orgUnits, setOrgUnits] = useState<Array<{ id: string; code: string; title: string; hasChildren: boolean }>>([])
  const [childUnits, setChildUnits] = useState<Array<{ id: string; code: string; title: string; hasChildren: boolean }>>([])
  const [selectedParentUnit, setSelectedParentUnit] = useState<string>('')

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PersonnelFormValues>({
    resolver: zodResolver(personnelFormSchema) as any,
    defaultValues: {
      ...defaultValues,
    },
  })

  useEffect(() => {
    // بارگذاری شهرها
    fetch('/api/settings/cities')
      .then(r => r.json())
      .then(data => setCities(data.cities || []))
      .catch(console.error)

    // بارگذاری واحدهای سازمانی سطح اول
    fetch('/api/organizational-units')
      .then(r => r.json())
      .then(data => {
        const units = (data.units || []).map((u: any) => ({
          id: u.id,
          code: u.code,
          title: u.title,
          hasChildren: u._count.children > 0
        }))
        setOrgUnits(units)
      })
      .catch(console.error)
  }, [])

  const handleParentUnitChange = async (parentId: string) => {
    setSelectedParentUnit(parentId)
    if (!parentId) {
      setChildUnits([])
      return
    }
    const res = await fetch(`/api/organizational-units?parentId=${parentId}`)
    const data = await res.json()
    setChildUnits((data.units || []).map((u: any) => ({ id: u.id, code: u.code, title: u.title, hasChildren: u._count.children > 0 })))
  }

  const employmentType = watch('employmentType')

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
            <Label htmlFor="nationalCode">کد ملی</Label>
            <Input id="nationalCode" {...register('nationalCode')} dir="ltr" maxLength={10} className="mt-1" placeholder="کد ملی ۱۰ رقمی" />
            <FieldError name="nationalCode" />
            <p className="text-xs text-muted-foreground mt-1">برای ارکان ثالث: فقط کد ملی الزامی است</p>
          </div>
          <div>
            <Label htmlFor="mobile">موبایل</Label>
            <Input id="mobile" {...register('mobile')} dir="ltr" placeholder="09xxxxxxxxx" maxLength={11} className="mt-1" />
            <FieldError name="mobile" />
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
            <Label htmlFor="gender">جنسیت</Label>
            <select id="gender" {...register('gender')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">انتخاب کنید</option>
              {Object.entries(genderLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <FieldError name="gender" />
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
            <Label htmlFor="personnelCode">کد پرسنلی</Label>
            <Input id="personnelCode" {...register('personnelCode')} dir="ltr" className="mt-1" placeholder="کد پرسنلی سازمانی" />
            <FieldError name="personnelCode" />
            <p className="text-xs text-muted-foreground mt-1">برای کارکنان رسمی و قراردادی الزامی است</p>
          </div>
          <div>
            <Label htmlFor="organizationalUnitId">واحد سازمانی</Label>
            <select 
              id="parentUnit" 
              value={selectedParentUnit} 
              onChange={(e) => handleParentUnitChange(e.target.value)} 
              className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">انتخاب کنید</option>
              {orgUnits.map(u => <option key={u.id} value={u.id}>{u.code} - {u.title}</option>)}
            </select>
          </div>
          {childUnits.length > 0 && (
            <div>
              <Label htmlFor="organizationalUnitId">زیرمجموعه</Label>
              <select id="organizationalUnitId" {...register('organizationalUnitId')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                <option value="">انتخاب کنید</option>
                {childUnits.map(u => <option key={u.id} value={u.id}>{u.code} - {u.title}</option>)}
            </select>
            <FieldError name="organizationalUnitId" />
          </div>
          )}
          <div>
            <Label htmlFor="position">سمت</Label>
            <Input id="position" {...register('position')} className="mt-1" />
            <FieldError name="position" />
          </div>
          <div>
            <Label htmlFor="employmentType">نوع استخدام</Label>
            <select id="employmentType" {...register('employmentType')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">انتخاب کنید</option>
              {Object.entries(employmentTypeLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <FieldError name="employmentType" />
          </div>
          {employmentType === 'PERMANENT' && (
            <div>
              <Label htmlFor="permanentType">نوع استخدام رسمی</Label>
              <select id="permanentType" {...register('permanentType')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
                <option value="">انتخاب کنید</option>
                <option value="OLD_HIRE">استخدام قدیم</option>
                <option value="CLAUSE_VAV">بند و</option>
                <option value="CLAUSE_DAL">بند د</option>
              </select>
              <FieldError name="permanentType" />
            </div>
          )}
          <div>
            <Label htmlFor="employmentDate">تاریخ استخدام</Label>
            <JalaliDatePicker value={watch('employmentDate') ?? ''} onChange={(v) => setValue('employmentDate', v, { shouldValidate: true })} error={!!errors.employmentDate} className="mt-1" />
            <FieldError name="employmentDate" />
          </div>
          <div>
            <Label htmlFor="workCity">شهر محل کار</Label>
            <select id="workCity" {...register('workCity')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">انتخاب کنید</option>
              {cities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <FieldError name="workCity" />
          </div>
          <div>
            <Label htmlFor="pxdCode">کد PXD (امور مالی)</Label>
            <Input
              id="pxdCode"
              {...register('pxdCode')}
              placeholder="مثال: 644"
              className="mt-1"
            />
            <FieldError name="pxdCode" />
          </div>
          <div>
            <Label htmlFor="employmentStatus">وضعیت کارمند</Label>
            <select id="employmentStatus" {...register('employmentStatus')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">انتخاب کنید</option>
              <option value="ACTIVE">شاغل</option>
              <option value="RETIRED">بازنشسته</option>
            </select>
            <FieldError name="employmentStatus" />
          </div>
          <div>
            <Label htmlFor="status">وضعیت کاربری</Label>
            <select id="status" {...register('status')} className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="">انتخاب کنید</option>
              <option value="ACTIVE">فعال</option>
              <option value="INACTIVE">غیرفعال</option>
            </select>
            <FieldError name="status" />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="isCooperativeMember"
              {...register('isCooperativeMember')}
              className="w-4 h-4 rounded border-input"
            />
            <Label htmlFor="isCooperativeMember" className="cursor-pointer">سهامدار تعاونی</Label>
          </div>
        </div>
      )}

      {/* Tab: Financial */}
      {activeTab === 'financial' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="cardNumber">شماره کارت</Label>
            <Input id="cardNumber" {...register('cardNumber')} dir="ltr" maxLength={16} placeholder="16 رقم" className="mt-1" />
            <FieldError name="cardNumber" />
          </div>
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
        </div>
      )}

      {/* Tab: Address */}
      {activeTab === 'address' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="col-span-full bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-2">
            <p className="text-sm text-blue-900 dark:text-blue-100">📍 آدرس محل سکونت خود را وارد نمایید. این آدرس برای کالاهایی که نیاز به ارسال به درب منزل دارند استفاده می‌شود.</p>
          </div>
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
