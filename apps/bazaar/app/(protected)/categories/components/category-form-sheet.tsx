// Source: apps/bazaar/app/products/components/product-form-sheet.tsx (ساختار Sheet + react-hook-form)
//       + vendor/metronic/.../store-inventory/components/category-form-sheet.tsx (مفهوم Sheet دسته‌بندی)
'use client'

import { useEffect, useMemo, useState } from 'react'
import { findNearestAncestorValue, inheritedPlaceholder } from '../lib/inherit'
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
import {
  useCreateCategory,
  useUpdateCategory,
  useMoveCategory,
  fetchSubtreeCounts,
} from '../hooks/use-categories'
import { getDescendantIds } from '../lib/tree'
import {
  defaultCategoryFormValues,
  categoryFormSchema,
  toCategoryPayload,
  parseNullableInt,
  type CategoryFormValues,
} from '../lib/validation'
import type { CategoryRow, SubtreeCounts } from '../types'
import { CategoryMoveConfirmDialog, type MoveConfirmMode } from './category-move-confirm-dialog'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

const NO_PARENT_VALUE = '__none__'

/** وضعیت تأیید جابه‌جایی والد / Q21 */
type MoveConfirmState = {
  pendingValues: CategoryFormValues
  subtreeCounts: SubtreeCounts
  newParentName: string | null
  /** Q21: تعداد کالاهای مستقیم روی والد جدید */
  parentProductCount: number
  mode: MoveConfirmMode
}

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
  const formId = `category-form-${mode}`

  // Q2=الف: مقادیر ارثی برای نمایش در placeholder فیلدهای edit — نزدیک‌ترین نیا با مقدار.
  // فقط در حالت ویرایش (category موجود است) محاسبه می‌شود؛ حالت جدید path ندارد.
  const inherited = useMemo(() => {
    if (isNewMode || !category) return null
    const resolve = (field: Parameters<typeof findNearestAncestorValue>[1]) =>
      findNearestAncestorValue(category, field, allCategories)
    return {
      discountPercent: resolve('discountPercent'),
      taxRatePercent: resolve('taxRatePercent'),
      minStockQty: resolve('minStockQty'),
      pricingMarkupPercent: resolve('pricingMarkupPercent'),
      pricingThreshold: resolve('pricingThreshold'),
      pricingStepBelow: resolve('pricingStepBelow'),
      pricingStepAtOrAbove: resolve('pricingStepAtOrAbove'),
    }
  }, [isNewMode, category, allCategories])
  const createMutation = useCreateCategory()
  const updateMutation = useUpdateCategory(category?.id ?? '')
  const moveMutation = useMoveCategory(category?.id ?? '')
  const isSaving =
    createMutation.isPending || updateMutation.isPending || moveMutation.isPending

  const [moveConfirm, setMoveConfirm] = useState<MoveConfirmState | null>(null)
  const [isLoadingCounts, setIsLoadingCounts] = useState(false)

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
    if (isNewMode || !category) {
      reset(defaultCategoryFormValues)
    } else {
      reset({
        name: category.name,
        parentId: category.parentId,
        skuPrefix: category.skuPrefix,
        numericCode: category.numericCode,
        discountPercent: category.discountPercent,
        taxRatePercent: category.taxRatePercent,
        minStockQty: category.minStockQty,
        pricingMarkupPercent: category.pricingMarkupPercent,
        pricingThreshold: category.pricingThreshold,
        pricingStepBelow: category.pricingStepBelow,
        pricingStepAtOrAbove: category.pricingStepAtOrAbove,
      })
    }
  }, [open, isNewMode, category, reset])

  // Parent picker: خود گره + نسل‌هایش + گروه‌های غیرفعال از گزینه‌ها حذف می‌شوند
  // Q21=ب: گروهی که کالا دارد هنوز انتخاب‌پذیر است (تأیید صریح می‌خواهد).
  const parentOptions = useMemo(() => {
    const active = allCategories.filter((c) => c.isActive)
    if (isNewMode || !category) return active
    const excluded = getDescendantIds(allCategories, category.id)
    return active.filter((c) => !excluded.has(c.id))
  }, [isNewMode, category, allCategories])

  async function onSubmit(values: CategoryFormValues) {
    if (isNewMode) {
      // Q21=ب: ابتدا ارسال بدون تأیید؛ اگر والد کالا داشت API 409 برمی‌گرداند
      // و پیامش نام «عمومی» و تعداد کالاها را دارد — در toast نمایش می‌دهیم
      // و با confirmRelocateItems=true دوباره می‌فرستیم (در dialog).
      // برای روش pre-fetch مستقیم، subtree counts والد را پیش از ارسال می‌خوانیم.
      const parentId = values.parentId
      if (parentId) {
        const parent = allCategories.find((c) => c.id === parentId)
        setIsLoadingCounts(true)
        try {
          const counts = await fetchSubtreeCounts(parentId)
          setIsLoadingCounts(false)
          // counts.productCount شامل همهٔ کالاهای زیردرخت است
          // ما می‌خواهیم بدانیم آیا والد مستقیم کالا دارد — اما می‌توانیم از counts استفاده کنیم
          // چون هنوز زیرگروهی برای آن والد نیست (API این گارد را بررسی می‌کند)
          if (counts.productCount > 0) {
            setMoveConfirm({
              pendingValues: values,
              subtreeCounts: counts,
              newParentName: parent?.name ?? null,
              parentProductCount: counts.productCount,
              mode: 'move-with-q21',
            })
            return
          }
        } catch {
          setIsLoadingCounts(false)
        }
      }
      const payload = toCategoryPayload(values)
      await createMutation.mutateAsync(payload)
      onOpenChange(false)
    } else {
      // ویرایش: اگر parentId تغییر کرده، تأیید جابه‌جایی می‌خواهد
      const originalParentId = category?.parentId ?? null
      const newParentId = values.parentId ?? null
      const parentChanged = newParentId !== originalParentId

      if (parentChanged && category) {
        const newParent = allCategories.find((c) => c.id === newParentId)
        setIsLoadingCounts(true)
        try {
          const counts = await fetchSubtreeCounts(category.id)
          setIsLoadingCounts(false)
          setMoveConfirm({
            pendingValues: values,
            subtreeCounts: counts,
            newParentName: newParent?.name ?? null,
            parentProductCount: 0,
            mode: 'move-only',
          })
        } catch {
          setIsLoadingCounts(false)
          // اگر fetch ناموفق بود، مستقیم ادامه می‌دهیم
          await doEdit(values, originalParentId, newParentId)
          onOpenChange(false)
        }
        return
      }

      await doEdit(values, originalParentId, newParentId)
      onOpenChange(false)
    }
  }

  async function doEdit(
    values: CategoryFormValues,
    originalParentId: string | null,
    newParentId: string | null,
  ) {
    const parentChanged = newParentId !== originalParentId
    // ابتدا move، سپس patch بقیهٔ فیلدها
    if (parentChanged) {
      await moveMutation.mutateAsync(newParentId)
    }
    const full = toCategoryPayload(values)
    // parentId از PATCH حذف می‌شود — جابه‌جایی از طریق /move انجام شد
    const { parentId: _, ...patchable } = full
    await updateMutation.mutateAsync(patchable)
  }

  async function handleMoveConfirm() {
    if (!moveConfirm) return
    const { pendingValues, mode } = moveConfirm

    if (mode === 'move-with-q21') {
      // Q21=ب: ایجاد با confirmRelocateItems=true
      const payload = { ...toCategoryPayload(pendingValues), confirmRelocateItems: true }
      await createMutation.mutateAsync(payload)
    } else {
      // edit: move + patch
      const originalParentId = category?.parentId ?? null
      const newParentId = pendingValues.parentId ?? null
      await doEdit(pendingValues, originalParentId, newParentId)
    }

    setMoveConfirm(null)
    onOpenChange(false)
  }

  const isAnySaving = isSaving || isLoadingCounts

  return (
    <>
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
                        <SelectItem value={NO_PARENT_VALUE}>
                          بدون والد (دستهٔ سطح بالا)
                        </SelectItem>
                        {parentOptions.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  گروه‌های غیرفعال در این فهرست نیستند. انتخاب والدی که کالا دارد، یک
                  زیرگروه «عمومی» خودکار ایجاد می‌کند (Q21=ب).
                </p>
                <FieldError message={errors.parentId?.message} />
              </div>

              {/* Q6=الف+ب: هر دو اختیاری — راهنما نشان می‌دهد از کجا ارث می‌برد */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-skuPrefix`}>پیشوند SKU</Label>
                  <Input
                    id={`${formId}-skuPrefix`}
                    placeholder="مثل «تحریر» — اختیاری"
                    {...register('skuPrefix', {
                      setValueAs: (v) => (v === '' ? null : v),
                    })}
                  />
                  <p className="text-xs text-muted-foreground">
                    خالی = از نزدیک‌ترین گروه کددار بالادست (Q6)
                  </p>
                  <FieldError message={errors.skuPrefix?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-numericCode`}>کد عددی (۰۰–۹۹)</Label>
                  <Controller
                    control={control}
                    name="numericCode"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-numericCode`}
                        type="number"
                        min={0}
                        max={99}
                        dir="ltr"
                        placeholder="خالی = از بالادست"
                        value={field.value ?? ''}
                        onChange={(e) =>
                          field.onChange(parseNullableInt(e.target.value))
                        }
                      />
                    )}
                  />
                  <p className="text-xs text-muted-foreground">خالی = از نزدیک‌ترین گروه کددار</p>
                  <FieldError message={errors.numericCode?.message} />
                </div>
              </div>

              {/* تخفیف فروشگاهی — null = ارث‌بری، 0 = صفر صریح */}
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-discountPercent`}>تخفیف فروشگاهی این دسته (٪)</Label>
                <Controller
                  control={control}
                  name="discountPercent"
                  render={({ field }) => (
                    <Input
                      id={`${formId}-discountPercent`}
                      type="number"
                      min={0}
                      max={100}
                      dir="ltr"
                      placeholder={inheritedPlaceholder(
                        inherited?.discountPercent ?? null,
                        'خالی = از گروه/سازمان بالادست',
                        '٪',
                      )}
                      value={field.value ?? ''}
                      onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                    />
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  خالی = از بالادست ارث می‌برد · ۰ = عدم تخفیف صریح ·
                  مستقل از طرح شرکت پشتیبان
                </p>
                <FieldError message={errors.discountPercent?.message} />
              </div>

              {/* قاعدهٔ قیمت‌گذاری — همه nullable */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-pricingMarkupPercent`}>ضریب قیمت (٪)</Label>
                  <Controller
                    control={control}
                    name="pricingMarkupPercent"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-pricingMarkupPercent`}
                        type="number"
                        min={0}
                        max={1000}
                        dir="ltr"
                        placeholder={inheritedPlaceholder(
                          inherited?.pricingMarkupPercent ?? null,
                          'از تنظیمات سازمان',
                          '٪',
                        )}
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                      />
                    )}
                  />
                  <FieldError message={errors.pricingMarkupPercent?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-pricingThreshold`}>آستانهٔ قیمت</Label>
                  <Controller
                    control={control}
                    name="pricingThreshold"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-pricingThreshold`}
                        type="number"
                        min={0}
                        dir="ltr"
                        placeholder={inheritedPlaceholder(
                          inherited?.pricingThreshold ?? null,
                          'از تنظیمات سازمان',
                        )}
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                      />
                    )}
                  />
                  <FieldError message={errors.pricingThreshold?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-pricingStepBelow`}>پله زیر آستانه</Label>
                  <Controller
                    control={control}
                    name="pricingStepBelow"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-pricingStepBelow`}
                        type="number"
                        min={0}
                        dir="ltr"
                        placeholder={inheritedPlaceholder(
                          inherited?.pricingStepBelow ?? null,
                          'از تنظیمات سازمان',
                        )}
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                      />
                    )}
                  />
                  <FieldError message={errors.pricingStepBelow?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`${formId}-pricingStepAtOrAbove`}>پله روی آستانه</Label>
                  <Controller
                    control={control}
                    name="pricingStepAtOrAbove"
                    render={({ field }) => (
                      <Input
                        id={`${formId}-pricingStepAtOrAbove`}
                        type="number"
                        min={0}
                        dir="ltr"
                        placeholder={inheritedPlaceholder(
                          inherited?.pricingStepAtOrAbove ?? null,
                          'از تنظیمات سازمان',
                        )}
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(parseNullableInt(e.target.value))}
                      />
                    )}
                  />
                  <FieldError message={errors.pricingStepAtOrAbove?.message} />
                </div>
              </div>
            </form>
          </SheetBody>
          <SheetFooter>
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isAnySaving}
            >
              انصراف
            </Button>
            <Button form={formId} type="submit" variant="primary" disabled={isAnySaving}>
              {isLoadingCounts
                ? 'در حال بررسی...'
                : isAnySaving
                  ? 'در حال ذخیره...'
                  : isNewMode
                    ? 'ثبت دسته‌بندی'
                    : 'ذخیره'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* دیالوگ تأیید جابه‌جایی والد / Q21 */}
      {moveConfirm && (
        <CategoryMoveConfirmDialog
          open={!!moveConfirm}
          onOpenChange={(v) => {
            if (!v) setMoveConfirm(null)
          }}
          categoryName={moveConfirm.mode === 'move-only' ? (category?.name ?? '') : (moveConfirm.pendingValues.name ?? '')}
          newParentName={moveConfirm.newParentName}
          subtreeCounts={moveConfirm.subtreeCounts}
          parentProductCount={moveConfirm.parentProductCount}
          mode={moveConfirm.mode}
          isPending={isSaving}
          onConfirm={handleMoveConfirm}
        />
      )}
    </>
  )
}
