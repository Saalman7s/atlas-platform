'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { createExpenseSchema, updateExpenseSchema, CreateExpenseValues, UpdateExpenseValues } from '@/lib/validations/expense'
import { useCreateExpense, useUpdateExpense } from '@/hooks/use-expenses'
import { usePromotionList } from '@/hooks/use-promotions'
import { useSupplierList } from '@/hooks/use-suppliers'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { JalaliDatePicker } from '@/components/ui/jalali-date-picker'
import { expenseCategoryLabels, EXPENSE_CATEGORIES } from '@/lib/constants/expense'
import { IRANIAN_BANKS } from '@/lib/constants/banks'
import { useNumberInput } from '@/hooks/use-number-input'

interface ExpenseFormProps {
  initialData?: Partial<CreateExpenseValues> & { id?: string; status?: string }
  isEdit?: boolean
}

export function ExpenseForm({ initialData, isEdit }: ExpenseFormProps) {
  const router = useRouter()
  const createExpense = useCreateExpense()
  const updateExpense = useUpdateExpense()
  const amountInput = useNumberInput(initialData?.amount ?? 0)

  const schema = isEdit ? updateExpenseSchema : createExpenseSchema

  const { data: promotionsData } = usePromotionList({ status: 'ACTIVE', limit: 100 })
  const promotions = promotionsData?.data?.items ?? []

  const { data: suppliersData } = useSupplierList({ limit: 100, isActive: true })
  const suppliers = suppliersData?.data?.items ?? []

  const { register, handleSubmit, setValue, watch, formState: { errors, isSubmitting } } = useForm<CreateExpenseValues>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      title: initialData?.title ?? '',
      amount: initialData?.amount ?? 0,
      category: (initialData?.category as CreateExpenseValues['category']) ?? 'OTHER',
      expenseDate: initialData?.expenseDate ?? '',
      description: initialData?.description ?? '',
      receiptNumber: initialData?.receiptNumber ?? '',
      promotionId: initialData?.promotionId ?? '',
      supplierId: initialData?.supplierId ?? '',
      contractId: initialData?.contractId ?? '',
      bankName: initialData?.bankName ?? '',
      bankAccount: initialData?.bankAccount ?? '',
    },
  })

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const num = amountInput.onChange(e.target.value)
    setValue('amount', num, { shouldValidate: true })
  }

  const onSubmit = async (data: CreateExpenseValues) => {
    if (isEdit && initialData?.id) {
      await updateExpense.mutateAsync({ id: initialData.id, data: data as UpdateExpenseValues })
    } else {
      await createExpense.mutateAsync(data)
    }
    router.push('/dashboard/expenses')
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* اطلاعات اصلی */}
      <div className="card p-6">
        <h3 className="font-semibold mb-5 flex items-center gap-2 text-base">
          <KeenIcon icon="receipt-square" className="text-warning" />
          اطلاعات هزینه
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5 md:col-span-2">
            <Label>عنوان هزینه <span className="text-destructive">*</span></Label>
            <Input {...register('title')} placeholder="عنوان هزینه را وارد کنید" />
            {errors.title && <p className="text-destructive text-xs">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>مبلغ (ریال) <span className="text-destructive">*</span></Label>
            <Input
              value={amountInput.display}
              onChange={handleAmountChange}
              placeholder="مثال: ۵,۰۰۰,۰۰۰"
              dir="ltr"
              className={errors.amount ? 'border-destructive' : ''}
            />
            {errors.amount && <p className="text-destructive text-xs">{errors.amount.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>دسته‌بندی <span className="text-destructive">*</span></Label>
            <Select
              defaultValue={watch('category')}
              onValueChange={(v) => setValue('category', v as CreateExpenseValues['category'])}
            >
              <SelectTrigger className={errors.category ? 'border-destructive' : ''}>
                <SelectValue placeholder="انتخاب دسته‌بندی" />
              </SelectTrigger>
              <SelectContent>
                {EXPENSE_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>{expenseCategoryLabels[c]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && <p className="text-destructive text-xs">{errors.category.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>تاریخ هزینه <span className="text-destructive">*</span></Label>
            <JalaliDatePicker
              value={watch('expenseDate')}
              onChange={(iso) => setValue('expenseDate', iso, { shouldValidate: true })}
              error={!!errors.expenseDate}
            />
            {errors.expenseDate && <p className="text-destructive text-xs">{errors.expenseDate.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>شماره رسید</Label>
            <Input {...register('receiptNumber')} placeholder="شماره رسید" dir="ltr" />
          </div>

          <div className="space-y-1.5">
            <Label>تبلیغ مرتبط (اختیاری)</Label>
            <Select
              defaultValue={watch('promotionId') ?? ''}
              onValueChange={(v) => setValue('promotionId', v === 'none' ? '' : v)}
            >
              <SelectTrigger><SelectValue placeholder="انتخاب تبلیغ" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون تبلیغ</SelectItem>
                {promotions.map((p: any) => (
                  <SelectItem key={p.id} value={p.id}>{p.title} ({p.code})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>تأمین‌کننده (اختیاری)</Label>
            <Select
              defaultValue={watch('supplierId') ?? ''}
              onValueChange={(v) => setValue('supplierId', v === 'none' ? '' : v)}
            >
              <SelectTrigger><SelectValue placeholder="انتخاب تأمین‌کننده" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون تأمین‌کننده</SelectItem>
                {suppliers.map((s: any) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label>توضیحات</Label>
            <textarea
              {...register('description')}
              rows={3}
              placeholder="توضیحات اختیاری..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
            />
          </div>
        </div>
      </div>

      {/* اطلاعات بانکی محل پرداخت */}
      <div className="card p-6">
        <h3 className="font-semibold mb-5 flex items-center gap-2 text-base">
          <KeenIcon icon="bank" className="text-info" />
          اطلاعات بانکی محل پرداخت
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <Label>نام بانک</Label>
            <Select
              defaultValue={watch('bankName') ?? ''}
              onValueChange={(v) => setValue('bankName', v === 'none' ? '' : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="انتخاب بانک" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون بانک</SelectItem>
                {IRANIAN_BANKS.map((bank) => (
                  <SelectItem key={bank} value={bank}>{bank}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>شماره حساب / شبا</Label>
            <Input
              {...register('bankAccount')}
              placeholder="مثال: IR۱۲۰۵۷۰..."
              dir="ltr"
            />
          </div>
        </div>
      </div>

      <div className="card p-5 flex justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/dashboard/expenses')}
          disabled={isSubmitting}
        >
          انصراف
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting
            ? 'در حال ذخیره...'
            : <><KeenIcon icon="check" className="me-1" />{isEdit ? 'بروزرسانی' : 'ثبت هزینه'}</>
          }
        </Button>
      </div>
    </form>
  )
}
