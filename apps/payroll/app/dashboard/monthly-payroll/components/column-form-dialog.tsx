// Source: Custom implementation for dynamic column configuration
'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Button,
  Label,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { toast } from 'sonner'

const columnFormSchema = z.object({
  fieldName: z
    .string()
    .min(1, 'نام فیلد الزامی است')
    .regex(/^[a-zA-Z][a-zA-Z0-9]*$/, 'نام فیلد باید با حرف انگلیسی شروع شود و فقط شامل حروف و اعداد باشد'),
  fieldLabel: z.string().min(1, 'برچسب فیلد الزامی است'),
  category: z.enum(['benefits', 'salaryDeductions', 'additionalBenefits', 'benefitDeductions', 'payment']),
  dataType: z.enum(['number', 'text']),
})

type ColumnFormValues = z.infer<typeof columnFormSchema>

interface ColumnFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  contractId: string
  column?: {
    id: string
    fieldName: string
    fieldLabel: string
    category: string
    dataType: string
  }
  onSuccess: () => void
}

const CATEGORY_LABELS: Record<string, string> = {
  benefits: 'حقوق و مزایا',
  salaryDeductions: 'کسورات حقوق',
  additionalBenefits: 'مزایای اضافی',
  benefitDeductions: 'کسورات مزایا',
  payment: 'پرداختی',
}

export function ColumnFormDialog({
  open,
  onOpenChange,
  contractId,
  column,
  onSuccess,
}: ColumnFormDialogProps) {
  const isEdit = !!column

  const form = useForm<ColumnFormValues>({
    resolver: zodResolver(columnFormSchema),
    defaultValues: {
      fieldName: '',
      fieldLabel: '',
      category: 'benefits',
      dataType: 'number',
    },
  })

  useEffect(() => {
    if (column) {
      form.reset({
        fieldName: column.fieldName,
        fieldLabel: column.fieldLabel,
        category: column.category as ColumnFormValues['category'],
        dataType: column.dataType as ColumnFormValues['dataType'],
      })
    } else {
      form.reset({
        fieldName: '',
        fieldLabel: '',
        category: 'benefits',
        dataType: 'number',
      })
    }
  }, [column, form])

  const onSubmit = async (data: ColumnFormValues) => {
    try {
      if (isEdit) {
        // Update existing column
        const response = await fetch(`/api/payroll-columns/${column.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fieldLabel: data.fieldLabel,
            category: data.category,
            dataType: data.dataType,
          }),
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || 'خطا در ویرایش ستون')
        }

        toast.success('ستون با موفقیت ویرایش شد')
      } else {
        // Create new column
        const response = await fetch('/api/payroll-columns', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contractId,
            ...data,
            isCustom: true,
          }),
        })

        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || 'خطا در ایجاد ستون')
        }

        toast.success('ستون جدید با موفقیت ایجاد شد')
      }

      onSuccess()
      onOpenChange(false)
      form.reset()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'خطا در ذخیره ستون')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'ویرایش ستون' : 'افزودن ستون جدید'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'برچسب و دسته‌بندی ستون را ویرایش کنید'
              : 'ستون سفارشی جدید برای فیش حقوقی ایجاد کنید'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fieldName">نام فیلد (انگلیسی)</Label>
            <Input
              id="fieldName"
              {...form.register('fieldName')}
              disabled={isEdit}
              placeholder="customBonus1"
              dir="ltr"
            />
            {form.formState.errors.fieldName && (
              <p className="text-sm text-destructive">{form.formState.errors.fieldName.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="fieldLabel">برچسب فیلد (فارسی)</Label>
            <Input
              id="fieldLabel"
              {...form.register('fieldLabel')}
              placeholder="پاداش ویژه"
            />
            {form.formState.errors.fieldLabel && (
              <p className="text-sm text-destructive">{form.formState.errors.fieldLabel.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">دسته‌بندی</Label>
            <Select
              value={form.watch('category')}
              onValueChange={(value) => form.setValue('category', value as ColumnFormValues['category'])}
            >
              <SelectTrigger id="category">
                <SelectValue placeholder="انتخاب دسته‌بندی" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.category && (
              <p className="text-sm text-destructive">{form.formState.errors.category.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="dataType">نوع داده</Label>
            <Select
              value={form.watch('dataType')}
              onValueChange={(value) => form.setValue('dataType', value as ColumnFormValues['dataType'])}
            >
              <SelectTrigger id="dataType">
                <SelectValue placeholder="انتخاب نوع داده" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="number">عدد</SelectItem>
                <SelectItem value="text">متن</SelectItem>
              </SelectContent>
            </Select>
            {form.formState.errors.dataType && (
              <p className="text-sm text-destructive">{form.formState.errors.dataType.message}</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
              انصراف
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'در حال ذخیره...' : isEdit ? 'ویرایش' : 'ایجاد'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
