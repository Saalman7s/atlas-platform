// Source: apps/bazaar/app/(protected)/brands/components/brand-form-sheet.tsx (همان الگو)
// Q23=الف · Q25=الف · Q26=الف · Q38=الف
// واحدهای سیستمی: نام/کد/بُعد/ضریب/اعشار فقط‌خواندنی + دلیل فارسی نمایش داده می‌شود.
'use client'

import { useEffect } from 'react'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { useCreateUnit, useUpdateUnit } from '../hooks/use-units'
import {
  defaultUnitFormValues,
  unitFormSchema,
  toUnitCreatePayload,
  UNIT_DIMENSIONS,
  DIMENSION_LABELS,
  type UnitFormValues,
} from '../lib/validation'
import type { UnitRow } from '../types'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function UnitFormSheet({
  mode,
  open,
  onOpenChange,
  unit,
}: {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  /** الزامی وقتی mode === 'edit' */
  unit?: UnitRow | null
}) {
  const isNewMode = mode === 'new'
  const isSystem = !isNewMode && (unit?.isSystem ?? false)
  const formId = `unit-form-${mode}`
  const createMutation = useCreateUnit()
  const updateMutation = useUpdateUnit(unit?.id ?? '')
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<UnitFormValues>({
    resolver: zodResolver(unitFormSchema),
    defaultValues: defaultUnitFormValues,
  })

  const watchedDimension = watch('dimension')

  useEffect(() => {
    if (!open) return
    if (isNewMode || !unit) {
      reset(defaultUnitFormValues)
    } else {
      reset({
        name: unit.name,
        code: unit.code,
        dimension: unit.dimension,
        factorToBase: unit.factorToBase,
        decimals: unit.decimals,
        note: unit.note ?? '',
      })
    }
  }, [open, isNewMode, unit, reset])

  async function onSubmit(values: UnitFormValues) {
    const payload = toUnitCreatePayload(values)
    if (isNewMode) {
      await createMutation.mutateAsync(payload)
    } else {
      // ویرایش: فقط فیلدهای مجاز ارسال می‌شود؛ سرور نیز بررسی می‌کند (Q38)
      await updateMutation.mutateAsync({
        name: isSystem ? undefined : values.name,
        code: isSystem ? undefined : values.code,
        dimension: isSystem ? undefined : values.dimension,
        factorToBase: isSystem ? undefined : values.factorToBase,
        decimals: isSystem ? undefined : values.decimals,
        note: values.note || undefined,
        isActive: unit?.isActive,
      })
    }
    onOpenChange(false)
  }

  async function handleActiveToggle(checked: boolean) {
    if (!unit) return
    await updateMutation.mutateAsync({ isActive: checked })
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>
            {isNewMode ? 'واحد جدید' : 'ویرایش واحد'}
            {isSystem && (
              <span className="mr-2 text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded">
                سیستمی
              </span>
            )}
          </SheetTitle>
        </SheetHeader>
        <SheetBody>
          {isSystem && (
            <div className="p-3 bg-muted rounded-md text-sm text-muted-foreground mb-4">
              نام، کد، بُعد، ضریب و رقم اعشار این واحد قفل است و قابل تغییر نیست (Q38). فقط
              فعال/غیرفعال‌کردن آزاد است.
            </div>
          )}
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* نام */}
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>
                نام واحد <span className="text-destructive">*</span>
              </Label>
              <Input
                id={`${formId}-name`}
                {...register('name')}
                readOnly={isSystem}
                className={isSystem ? 'opacity-60 cursor-not-allowed' : ''}
              />
              <FieldError message={errors.name?.message} />
            </div>

            {/* کد */}
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-code`}>
                کد واحد <span className="text-destructive">*</span>
              </Label>
              <Input
                id={`${formId}-code`}
                {...register('code')}
                readOnly={isSystem}
                className={isSystem ? 'opacity-60 cursor-not-allowed' : ''}
                dir="ltr"
              />
              <FieldError message={errors.code?.message} />
            </div>

            {/* بُعد */}
            <div className="space-y-1.5">
              <Label>
                بُعد <span className="text-destructive">*</span>
              </Label>
              {isSystem ? (
                <Input
                  value={DIMENSION_LABELS[watchedDimension]}
                  readOnly
                  className="opacity-60 cursor-not-allowed"
                />
              ) : (
                <Select
                  value={watchedDimension}
                  onValueChange={(v) => setValue('dimension', v as UnitFormValues['dimension'])}
                  disabled={isSystem}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="انتخاب بُعد" />
                  </SelectTrigger>
                  <SelectContent>
                    {UNIT_DIMENSIONS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {DIMENSION_LABELS[d]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <FieldError message={errors.dimension?.message} />
            </div>

            {/* ضریب */}
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-factor`}>
                ضریب نسبت به پایهٔ بُعد <span className="text-destructive">*</span>
              </Label>
              <Input
                id={`${formId}-factor`}
                type="number"
                min={1}
                step={1}
                {...register('factorToBase', { valueAsNumber: true })}
                readOnly={isSystem}
                className={isSystem ? 'opacity-60 cursor-not-allowed' : ''}
                dir="ltr"
              />
              <FieldError message={errors.factorToBase?.message} />
            </div>

            {/* رقم اعشار */}
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-decimals`}>
                رقم اعشار مجاز (۰–۳) <span className="text-destructive">*</span>
              </Label>
              <Input
                id={`${formId}-decimals`}
                type="number"
                min={0}
                max={3}
                step={1}
                {...register('decimals', { valueAsNumber: true })}
                readOnly={isSystem}
                className={isSystem ? 'opacity-60 cursor-not-allowed' : ''}
                dir="ltr"
              />
              <FieldError message={errors.decimals?.message} />
            </div>

            {/* یادداشت */}
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-note`}>یادداشت</Label>
              <Input id={`${formId}-note`} {...register('note')} />
              <FieldError message={errors.note?.message} />
            </div>
          </form>

          {/* فعال/غیرفعال — جدا از فرم اصلی چون مستقیم ارسال می‌شود */}
          {!isNewMode && unit && (
            <div className="flex items-center justify-between pt-4 border-t mt-4">
              <Label htmlFor={`${formId}-active`}>فعال</Label>
              <Switch
                id={`${formId}-active`}
                checked={unit.isActive}
                onCheckedChange={handleActiveToggle}
                disabled={isSaving}
              />
            </div>
          )}
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            انصراف
          </Button>
          <Button form={formId} type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'در حال ذخیره...' : isNewMode ? 'ثبت واحد' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
