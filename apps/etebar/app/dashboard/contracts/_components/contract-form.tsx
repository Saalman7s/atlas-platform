'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker'
import { createContractSchema, type CreateContractValues } from '@/lib/validations/contract'
import { useCreateContract } from '@/hooks/use-contracts'

const typeLabels: Record<string, string> = {
  FACILITATION: 'تسهیلاتی',
  ADVERTISING: 'تبلیغاتی',
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function ContractForm({ supplierId }: { supplierId?: string }) {
  const router = useRouter()
  const createMutation = useCreateContract()
  const [suppliers, setSuppliers] = useState<{ id: string; name: string; code: string }[]>([])

  useEffect(() => {
    fetch('/api/suppliers?limit=100').then(r => r.json()).then(j => {
      setSuppliers(j?.data?.items ?? j?.data ?? [])
    })
  }, [])

  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<CreateContractValues>({
    resolver: zodResolver(createContractSchema),
    defaultValues: { supplierId: supplierId ?? '', type: 'FACILITATION', fixedFee: 0, variableRate: 0, advertisingFee: 0, maxMonthlyCredit: 0 },
  })

  const selectedType = watch('type')

  async function onSubmit(values: CreateContractValues) {
    try {
      await createMutation.mutateAsync(values)
      toast.success('قرارداد با موفقیت ثبت شد')
      router.push('/dashboard/contracts')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'خطا در ثبت قرارداد')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* اطلاعات اصلی */}
      <Card className="p-6">
        <h3 className="font-semibold text-sm mb-5 pb-3 border-b border-border">اطلاعات اصلی قرارداد</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <Label htmlFor="contractNumber">شماره قرارداد <span className="text-destructive">*</span></Label>
            <Input id="contractNumber" {...register('contractNumber')} placeholder="مثال: CT-1403-001" />
            <FieldError message={errors.contractNumber?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="title">عنوان قرارداد <span className="text-destructive">*</span></Label>
            <Input id="title" {...register('title')} placeholder="عنوان قرارداد را وارد کنید" />
            <FieldError message={errors.title?.message} />
          </div>
          <div className="space-y-1.5">
            <Label>تأمین‌کننده <span className="text-destructive">*</span></Label>
            <Select value={watch('supplierId')} onValueChange={v => setValue('supplierId', v, { shouldValidate: true })}>
              <SelectTrigger><SelectValue placeholder="انتخاب فروشگاه..." /></SelectTrigger>
              <SelectContent>
                {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>)}
              </SelectContent>
            </Select>
            <FieldError message={errors.supplierId?.message} />
          </div>
          <div className="space-y-1.5">
            <Label>نوع قرارداد <span className="text-destructive">*</span></Label>
            <Select value={selectedType} onValueChange={v => setValue('type', v as 'FACILITATION' | 'ADVERTISING', { shouldValidate: true })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(typeLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
            <FieldError message={errors.type?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="startDate">تاریخ شروع <span className="text-destructive">*</span></Label>
            <JalaliDatePicker value={watch('startDate')} onChange={(v) => setValue('startDate', v, { shouldValidate: true })} error={!!errors.startDate} />
            <FieldError message={errors.startDate?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="endDate">تاریخ پایان <span className="text-destructive">*</span></Label>
            <JalaliDatePicker value={watch('endDate')} onChange={(v) => setValue('endDate', v, { shouldValidate: true })} error={!!errors.endDate} />
            <FieldError message={errors.endDate?.message} />
          </div>
        </div>
      </Card>

      {/* مالی */}
      <Card className="p-6">
        <h3 className="font-semibold text-sm mb-5 pb-3 border-b border-border">اطلاعات مالی</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <Label htmlFor="fixedFee">کارمزد ثابت (ریال)</Label>
            <Input id="fixedFee" type="number" min={0} {...register('fixedFee', { valueAsNumber: true })} />
            <FieldError message={errors.fixedFee?.message} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="variableRate">نرخ متغیر (%)</Label>
            <Input id="variableRate" type="number" min={0} max={100} step="0.01" {...register('variableRate', { valueAsNumber: true })} />
            <FieldError message={errors.variableRate?.message} />
          </div>
          {selectedType === 'ADVERTISING' && (
            <div className="space-y-1.5">
              <Label htmlFor="advertisingFee">هزینه تبلیغات (ریال)</Label>
              <Input id="advertisingFee" type="number" min={0} {...register('advertisingFee', { valueAsNumber: true })} />
              <FieldError message={errors.advertisingFee?.message} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="maxMonthlyCredit">سقف اعتبار ماهانه (ریال)</Label>
            <Input id="maxMonthlyCredit" type="number" min={0} {...register('maxMonthlyCredit', { valueAsNumber: true })} />
            <FieldError message={errors.maxMonthlyCredit?.message} />
          </div>
        </div>
      </Card>

      {/* توضیحات */}
      <Card className="p-6">
        <h3 className="font-semibold text-sm mb-5 pb-3 border-b border-border">توضیحات و شرایط</h3>
        <div className="grid grid-cols-1 gap-5">
          <div className="space-y-1.5">
            <Label htmlFor="description">توضیحات</Label>
            <Textarea id="description" {...register('description')} rows={3} placeholder="توضیحات قرارداد..." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="terms">شرایط قرارداد</Label>
            <Textarea id="terms" {...register('terms')} rows={4} placeholder="شرایط و ضوابط قرارداد..." />
          </div>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>انصراف</Button>
        <Button type="submit" disabled={createMutation.isPending}>
          {createMutation.isPending ? 'در حال ثبت...' : 'ثبت قرارداد'}
        </Button>
      </div>
    </form>
  )
}
