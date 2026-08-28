// Source: apps/bazaar/app/categories/components/category-form-sheet.tsx (همان الگو، بدون فیلد والد)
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
import { useCreateBrand, useUpdateBrand } from '../hooks/use-brands'
import {
  defaultBrandFormValues,
  brandFormSchema,
  toBrandPayload,
  type BrandFormValues,
} from '../lib/validation'
import type { BrandRow } from '../types'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function BrandFormSheet({
  mode,
  open,
  onOpenChange,
  brand,
}: {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  /** الزامی وقتی mode === 'edit' */
  brand?: BrandRow | null
}) {
  const isNewMode = mode === 'new'
  // هر دو نمونه (new/edit) همیشه mount هستند (Sheet بسته را unmount نمی‌کند)، پس id باید یکتا باشد
  const formId = `brand-form-${mode}`
  const createMutation = useCreateBrand()
  const updateMutation = useUpdateBrand(brand?.id ?? '')
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<BrandFormValues>({
    resolver: zodResolver(brandFormSchema),
    defaultValues: defaultBrandFormValues,
  })

  useEffect(() => {
    if (!open) return
    reset(isNewMode || !brand ? defaultBrandFormValues : { name: brand.name })
  }, [open, isNewMode, brand, reset])

  async function onSubmit(values: BrandFormValues) {
    const payload = toBrandPayload(values)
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
          <SheetTitle>{isNewMode ? 'برند جدید' : 'ویرایش برند'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>
                نام برند <span className="text-destructive">*</span>
              </Label>
              <Input id={`${formId}-name`} {...register('name')} />
              <FieldError message={errors.name?.message} />
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            انصراف
          </Button>
          <Button form={formId} type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'در حال ذخیره...' : isNewMode ? 'ثبت برند' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
