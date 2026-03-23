'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { createContractSchema, updateContractSchema, CreateContractValues, UpdateContractValues } from '@/lib/validations/contract'
import { useCreateContract, useUpdateContract } from '@/hooks/use-contracts'
import { useSupplierList } from '@/hooks/use-suppliers'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatNumber } from '@/lib/utils/format'

function generateContractNumber() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const rand = Math.floor(100 + Math.random() * 900)
  return `CNT-${y}${m}${day}-${rand}`
}

interface ContractFormProps {
  initialData?: Partial<CreateContractValues> & { id?: string; status?: string }
  isEdit?: boolean
}

export function ContractForm({ initialData, isEdit }: ContractFormProps) {
  const router = useRouter()
  const createContract = useCreateContract()
  const updateContract = useUpdateContract()
  const [displayAmount, setDisplayAmount] = useState(initialData?.totalAmount ? formatNumber(initialData.totalAmount) : '')

  const isDraft = !isEdit || initialData?.status === 'DRAFT'
  const schema = isDraft ? createContractSchema : updateContractSchema

  const { data: suppliersData } = useSupplierList({ limit: 100, isActive: true })
  const suppliers = suppliersData?.data?.items ?? []

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<CreateContractValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: {
      contractNumber: initialData?.contractNumber ?? generateContractNumber(),
      title: initialData?.title ?? '',
      supplierId: initialData?.supplierId ?? '',
      type: initialData?.type ?? 'GOODS',
      startDate: initialData?.startDate ?? '',
      endDate: initialData?.endDate ?? '',
      totalAmount: initialData?.totalAmount ?? 0,
      maxCreditAmount: initialData?.maxCreditAmount,
      interestRate: initialData?.interestRate,
      description: initialData?.description ?? '',
      terms: initialData?.terms ?? '',
    },
  })

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, '')
    const num = parseInt(raw) || 0
    setValue('totalAmount', num, { shouldValidate: true })
    setDisplayAmount(num > 0 ? formatNumber(num) : '')
  }

  const onSubmit = async (data: CreateContractValues) => {
    if (isEdit && initialData?.id) {
      await updateContract.mutateAsync({ id: initialData.id, data: data as UpdateContractValues })
    } else {
      await createContract.mutateAsync(data)
    }
    router.push('/dashboard/contracts')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* بخش ۱: اطلاعات اصلی */}
      <div className="card p-6">
        <h3 className="font-semibold mb-5 flex items-center gap-2 text-base">
          <KeenIcon icon="document" className="text-primary" />
          اطلاعات قرارداد
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="contractNumber" className="required mb-1 block">شماره قرارداد</Label>
            <Input id="contractNumber" {...register('contractNumber')} dir="ltr" disabled={isEdit && !isDraft} className={errors.contractNumber ? 'border-destructive' : ''} />
            {errors.contractNumber && <p className="text-destructive text-xs mt-1">{errors.contractNumber.message}</p>}
          </div>
          <div className="md:col-span-1">
            <Label htmlFor="title" className="required mb-1 block">عنوان قرارداد</Label>
            <Input id="title" {...register('title')} placeholder="عنوان کامل قرارداد" className={errors.title ? 'border-destructive' : ''} />
            {errors.title && <p className="text-destructive text-xs mt-1">{errors.title.message}</p>}
          </div>
          <div>
            <Label className="required mb-1 block">تأمین‌کننده</Label>
            <Select defaultValue={initialData?.supplierId} disabled={isEdit && !isDraft}
              onValueChange={(v) => setValue('supplierId', v, { shouldValidate: true })}>
              <SelectTrigger className={errors.supplierId ? 'border-destructive' : ''}>
                <SelectValue placeholder="انتخاب تأمین‌کننده..." />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((s: { id: string; name: string; category: string }) => (
                  <SelectItem key={s.id} value={s.id}>{s.name} — {s.category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.supplierId && <p className="text-destructive text-xs mt-1">{errors.supplierId.message}</p>}
          </div>
          <div>
            <Label className="required mb-1 block">نوع قرارداد</Label>
            <Select defaultValue={initialData?.type ?? 'GOODS'} disabled={isEdit && !isDraft}
              onValueChange={(v) => setValue('type', v as 'GOODS' | 'SERVICE' | 'MIXED', { shouldValidate: true })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="GOODS">کالایی</SelectItem>
                <SelectItem value="SERVICE">خدماتی</SelectItem>
                <SelectItem value="MIXED">ترکیبی</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="startDate" className="required mb-1 block">تاریخ شروع</Label>
            <Input id="startDate" {...register('startDate')} type="date" dir="ltr" disabled={isEdit && !isDraft} className={errors.startDate ? 'border-destructive' : ''} />
            {errors.startDate && <p className="text-destructive text-xs mt-1">{errors.startDate.message}</p>}
          </div>
          <div>
            <Label htmlFor="endDate" className="required mb-1 block">تاریخ پایان</Label>
            <Input id="endDate" {...register('endDate')} type="date" dir="ltr" className={errors.endDate ? 'border-destructive' : ''} />
            {errors.endDate && <p className="text-destructive text-xs mt-1">{errors.endDate.message}</p>}
          </div>
        </div>
      </div>

      {/* بخش ۲: اطلاعات مالی */}
      <div className="card p-6">
        <h3 className="font-semibold mb-5 flex items-center gap-2 text-base">
          <KeenIcon icon="dollar" className="text-success" />
          اطلاعات مالی
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <Label htmlFor="totalAmount" className="required mb-1 block">مبلغ کل (ریال)</Label>
            <Input id="totalAmount" value={displayAmount} onChange={handleAmountChange} dir="ltr"
              disabled={isEdit && !isDraft} className={errors.totalAmount ? 'border-destructive' : ''} placeholder="0" />
            {errors.totalAmount && <p className="text-destructive text-xs mt-1">{errors.totalAmount.message}</p>}
          </div>
          <div>
            <Label htmlFor="maxCreditAmount" className="mb-1 block">سقف اعتبار (ریال)</Label>
            <Input id="maxCreditAmount" type="number" {...register('maxCreditAmount', { valueAsNumber: true })} dir="ltr" placeholder="اختیاری" />
          </div>
          <div>
            <Label htmlFor="interestRate" className="mb-1 block">نرخ سود پیش‌فرض (٪)</Label>
            <Input id="interestRate" type="number" step="0.5" min="0" max="100" {...register('interestRate', { valueAsNumber: true })} dir="ltr" placeholder="0" />
          </div>
        </div>
      </div>

      {/* بخش ۳: شرایط و توضیحات */}
      <div className="card p-6">
        <h3 className="font-semibold mb-5 flex items-center gap-2 text-base">
          <KeenIcon icon="notepad-edit" className="text-info" />
          شرایط و توضیحات
        </h3>
        <div className="space-y-4">
          <div>
            <Label htmlFor="terms" className="mb-1 block">شرایط قرارداد</Label>
            <textarea id="terms" {...register('terms')} rows={4} placeholder="شرایط همکاری، نحوه پرداخت، تعهدات طرفین..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
          <div>
            <Label htmlFor="description" className="mb-1 block">توضیحات</Label>
            <textarea id="description" {...register('description')} rows={3} placeholder="توضیحات اضافی..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
        </div>
      </div>

      {/* دکمه‌ها */}
      <div className="flex gap-3 justify-end">
        <Button type="button" variant="outline" onClick={() => router.push('/dashboard/contracts')} disabled={isSubmitting}>انصراف</Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? (
            <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin me-2" />{isEdit ? 'بروزرسانی...' : 'ثبت قرارداد...'}</>
          ) : (
            <><KeenIcon icon="check" className="me-1" />{isEdit ? 'بروزرسانی قرارداد' : 'ثبت قرارداد'}</>
          )}
        </Button>
      </div>
    </form>
  )
}
