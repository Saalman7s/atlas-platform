// Source: apps/bazaar/app/products/components/product-form-sheet.tsx (ساختار Sheet + react-hook-form)
//       + vendor/metronic/.../store-inventory/components/category-form-sheet.tsx (مفهوم Sheet دسته‌بندی)
'use client'

import { useEffect, useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { useCreateCategory, useUpdateCategory } from '../hooks/use-categories'
import { getDescendantIds } from '../lib/tree'
import {
  defaultCategoryFormValues,
  categoryFormSchema,
  toCategoryPayload,
  type CategoryFormValues,
} from '../lib/validation'
import type { CategoryRow } from '../types'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

const NO_PARENT_VALUE = '__none__'

export function CategoryFormSheet({
  mode,
  open,
  onOpenChange,
  category,
  allCategories,
}: {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  /** الزامی وقتی mode === 'edit' */
  category?: CategoryRow | null
  /** برای پرکردن گزینه‌های «دستهٔ والد» */
  allCategories: CategoryRow[]
}) {
  const isNewMode = mode === 'new'
  // هر دو نمونه (new/edit) همیشه mount هستند (Sheet بسته را unmount نمی‌کند)، پس id باید یکتا باشد
  const formId = `category-form-${mode}`
  const createMutation = useCreateCategory()
  const updateMutation = useUpdateCategory(category?.id ?? '')
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: defaultCategoryFormValues,
  })

  useEffect(() => {
    if (!open) return
    reset(
      isNewMode || !category
        ? defaultCategoryFormValues
        : { name: category.name, parentId: category.parentId },
    )
  }, [open, isNewMode, category, reset])

  // در حالت ویرایش، خود دسته و همهٔ زیردسته‌هایش نباید در گزینه‌های والد باشند (جلوگیری از حلقه)
  const parentOptions = useMemo(() => {
    if (isNewMode || !category) return allCategories
    const excluded = getDescendantIds(allCategories, category.id)
    return allCategories.filter((c) => !excluded.has(c.id))
  }, [isNewMode, category, allCategories])

  async function onSubmit(values: CategoryFormValues) {
    const payload = toCategoryPayload(values)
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
          <SheetTitle>{isNewMode ? 'دسته‌بندی جدید' : 'ویرایش دسته‌بندی'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>
                نام دسته‌بندی <span className="text-destructive">*</span>
              </Label>
              <Input id={`${formId}-name`} {...register('name')} />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-parent`}>دستهٔ والد</Label>
              <Controller
                control={control}
                name="parentId"
                render={({ field }) => (
                  <Select
                    value={field.value ?? NO_PARENT_VALUE}
                    onValueChange={(v) => field.onChange(v === NO_PARENT_VALUE ? null : v)}
                  >
                    <SelectTrigger id={`${formId}-parent`}>
                      <SelectValue placeholder="بدون والد (دستهٔ سطح بالا)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_PARENT_VALUE}>بدون والد (دستهٔ سطح بالا)</SelectItem>
                      {parentOptions.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={errors.parentId?.message} />
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            انصراف
          </Button>
          <Button form={formId} type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'در حال ذخیره...' : isNewMode ? 'ثبت دسته‌بندی' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
