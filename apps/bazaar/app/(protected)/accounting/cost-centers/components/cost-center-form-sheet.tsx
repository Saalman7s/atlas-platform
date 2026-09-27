// Source: apps/bazaar/app/(protected)/accounting/books/components/book-set-form-sheet.tsx
// (همان الگوی Sheet + react-hook-form + zod) + فیلد parentId (select از لیست موجود).
'use client'

import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { useCreateCostCenter, useUpdateCostCenter } from '../hooks/use-cost-centers'
import {
  defaultCostCenterFormValues,
  costCenterFormSchema,
  toCostCenterPayload,
  type CostCenterFormValues,
} from '../lib/validation'
import type { CostCenterRow } from '../types'
import { getDescendantIds } from '@/lib/accounting/tree'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function CostCenterFormSheet({
  mode,
  open,
  onOpenChange,
  costCenter,
  allItems,
}: {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  costCenter?: CostCenterRow | null
  /** همهٔ مراکز هزینه — برای select والد */
  allItems: CostCenterRow[]
}) {
  const isNewMode = mode === 'new'
  const formId = `cost-center-form-${mode}`
  const createMutation = useCreateCostCenter()
  const updateMutation = useUpdateCostCenter(costCenter?.id ?? '')
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CostCenterFormValues>({
    resolver: zodResolver(costCenterFormSchema),
    defaultValues: defaultCostCenterFormValues,
  })

  useEffect(() => {
    if (!open) return
    reset(
      isNewMode || !costCenter
        ? defaultCostCenterFormValues
        : {
            code: costCenter.code,
            name: costCenter.name,
            parentId: costCenter.parentId,
            description: costCenter.description,
            isActive: costCenter.isActive,
          },
    )
  }, [open, isNewMode, costCenter, reset])

  const isActive = watch('isActive')
  const selectedParentId = watch('parentId')

  // گزینه‌های مجاز والد: نه خودش و نه فرزندانش (جلوگیری از حلقه)
  const allowedParents = useMemo(() => {
    if (isNewMode || !costCenter) return allItems
    const excludeIds = getDescendantIds(allItems, costCenter.id)
    return allItems.filter((item) => !excludeIds.has(item.id))
  }, [isNewMode, costCenter, allItems])

  async function onSubmit(values: CostCenterFormValues) {
    const payload = toCostCenterPayload(values)
    if (isNewMode) {
      await createMutation.mutateAsync(payload)
    } else {
      await updateMutation.mutateAsync(payload)
    }
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{isNewMode ? 'مرکز هزینهٔ جدید' : 'ویرایش مرکز هزینه'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>
                نام مرکز هزینه <span className="text-destructive">*</span>
              </Label>
              <Input id={`${formId}-name`} placeholder="اداری" {...register('name')} />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-code`}>
                کد <span className="text-destructive">*</span>
              </Label>
              <Input
                id={`${formId}-code`}
                placeholder="100"
                dir="ltr"
                {...register('code')}
              />
              <p className="text-xs text-muted-foreground">ارقام فارسی خودکار به لاتین تبدیل می‌شوند</p>
              <FieldError message={errors.code?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-parentId`}>مرکز هزینهٔ والد</Label>
              <select
                id={`${formId}-parentId`}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                value={selectedParentId ?? ''}
                onChange={(e) =>
                  setValue('parentId', e.target.value || null, { shouldDirty: true })
                }
              >
                <option value="">— بدون والد (ریشه) —</option>
                {allowedParents.map((item) => (
                  <option key={item.id} value={item.id}>
                    {'  '.repeat(item.depth)}{item.code} — {item.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.parentId?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-description`}>توضیحات</Label>
              <Textarea id={`${formId}-description`} rows={3} {...register('description')} />
              <FieldError message={errors.description?.message} />
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <Label htmlFor={`${formId}-isActive`} className="cursor-pointer">
                  فعال
                </Label>
                <p className="text-xs text-muted-foreground mt-1">
                  مرکز هزینهٔ غیرفعال در فرم‌های جدید نشان داده نمی‌شود.
                </p>
              </div>
              <Switch
                id={`${formId}-isActive`}
                checked={isActive}
                onCheckedChange={(v) => setValue('isActive', v, { shouldDirty: true })}
              />
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            انصراف
          </Button>
          <Button form={formId} type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'در حال ذخیره...' : isNewMode ? 'ثبت مرکز هزینه' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
