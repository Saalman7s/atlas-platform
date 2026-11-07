'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { supplierFormSchema, SupplierFormValues } from '@/lib/validations/supplier'
import { useCreateSupplier, useUpdateSupplier } from '@/hooks/use-suppliers'
import { SUPPLIER_CATEGORIES } from '@/lib/constants/supplier'
import { withLatinDigits } from '@/lib/input-normalizers'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

const PROVINCES = ['تهران','اصفهان','خراسان رضوی','آذربایجان شرقی','فارس','البرز','قم','مازندران','گیلان','خوزستان','سایر']

interface SupplierFormProps {
  initialData?: Partial<SupplierFormValues> & { id?: string }
}

export function SupplierForm({ initialData }: SupplierFormProps) {
  const router = useRouter()
  const createSupplier = useCreateSupplier()
  const updateSupplier = useUpdateSupplier()
  const isEdit = !!initialData?.id

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema) as any,
    defaultValues: {
      name: initialData?.name ?? '',
      code: initialData?.code ?? '',
      ownerName: initialData?.ownerName ?? '',
      category: initialData?.category ?? '',
      phone: initialData?.phone ?? '',
      mobile: initialData?.mobile ?? '',
      address: initialData?.address ?? '',
      city: initialData?.city ?? '',
      province: initialData?.province ?? '',
      commissionRate: initialData?.commissionRate ?? 0,
      isActive: initialData?.isActive ?? true,
    },
  })

  const onSubmit = async (values: SupplierFormValues) => {
    if (isEdit && initialData?.id) {
      await updateSupplier.mutateAsync({ id: initialData.id, data: values as Record<string, unknown> })
    } else {
      await createSupplier.mutateAsync(values as Record<string, unknown>)
    }
    router.push('/dashboard/suppliers')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* اطلاعات اصلی */}
      <div className="card p-6">
        <h3 className="font-semibold mb-5 flex items-center gap-2">
          <KeenIcon icon="shop" className="text-primary" />
          اطلاعات فروشگاه
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="name" className="required">نام فروشگاه</Label>
            <Input id="name" {...register('name')} placeholder="نام فروشگاه را وارد کنید" className="mt-1" />
            {errors.name && <p className="text-destructive text-xs mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <Label htmlFor="code" className="required">کد فروشگاه</Label>
            <Input id="code" {...register('code')} placeholder="مثال: SUP001" className="mt-1" dir="ltr" disabled={isEdit} />
            {errors.code && <p className="text-destructive text-xs mt-1">{errors.code.message}</p>}
          </div>
          <div>
            <Label htmlFor="ownerName">نام مالک</Label>
            <Input id="ownerName" {...register('ownerName')} placeholder="نام و نام خانوادگی مالک" className="mt-1" />
          </div>
          <div>
            <Label htmlFor="category" className="required">دسته‌بندی</Label>
            <select id="category" {...register('category')} className="mt-1 w-full h-10 rounded-lg border border-input bg-background px-3 text-sm">
              <option value="">انتخاب دسته‌بندی...</option>
              {SUPPLIER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {errors.category && <p className="text-destructive text-xs mt-1">{errors.category.message}</p>}
          </div>
          <div>
            <Label htmlFor="phone">تلفن</Label>
            <Input id="phone" {...withLatinDigits(register('phone'))} placeholder="۰۲۱XXXXXXXX" className="mt-1" dir="ltr" inputMode="numeric" />
          </div>
          <div>
            <Label htmlFor="mobile">موبایل</Label>
            <Input id="mobile" {...withLatinDigits(register('mobile'))} placeholder="۰۹XXXXXXXXX" className="mt-1" dir="ltr" inputMode="numeric" />
          </div>
          <div>
            <Label htmlFor="commissionRate">نرخ کمیسیون (٪)</Label>
            <Input id="commissionRate" type="number" step="0.5" min="0" max="100" {...register('commissionRate', { valueAsNumber: true })} className="mt-1" dir="ltr" />
            {errors.commissionRate && <p className="text-destructive text-xs mt-1">{errors.commissionRate.message}</p>}
          </div>
          <div className="flex items-center gap-3 pt-6">
            <input type="checkbox" id="isActive" {...register('isActive')} className="w-4 h-4" />
            <Label htmlFor="isActive">فعال</Label>
          </div>
        </div>
      </div>

      {/* آدرس */}
      <div className="card p-6">
        <h3 className="font-semibold mb-5 flex items-center gap-2">
          <KeenIcon icon="geolocation" className="text-info" />
          آدرس
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="province">استان</Label>
            <select id="province" {...register('province')} className="mt-1 w-full h-10 rounded-lg border border-input bg-background px-3 text-sm">
              <option value="">انتخاب استان...</option>
              {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <Label htmlFor="city">شهر</Label>
            <Input id="city" {...register('city')} placeholder="شهر" className="mt-1" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="address">آدرس کامل</Label>
            <textarea id="address" {...register('address')} rows={3} placeholder="آدرس کامل فروشگاه..." className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
        </div>
      </div>

      {/* دکمه‌ها */}
      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={() => router.push('/dashboard/suppliers')} disabled={isSubmitting}>انصراف</Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? (
            <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin me-2" />{isEdit ? 'در حال بروزرسانی...' : 'در حال ثبت...'}</>
          ) : (
            <><KeenIcon icon="check" className="me-1" />{isEdit ? 'بروزرسانی فروشگاه' : 'ثبت فروشگاه'}</>
          )}
        </Button>
      </div>
    </form>
  )
}
