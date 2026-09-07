// Source: apps/bazaar/app/(protected)/categories/components/category-form-sheet.tsx (ساختار Sheet + react-hook-form)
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
import { Button, Input, Label, Textarea } from '@atlas/ui'
import { useCreateSupplier, useUpdateSupplier } from '../hooks/use-suppliers'
import {
  defaultSupplierFormValues,
  supplierFormSchema,
  toSupplierPayload,
  type SupplierFormValues,
} from '../lib/validation'
import type { SupplierRow } from '../types'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function SupplierFormSheet({
  mode,
  open,
  onOpenChange,
  supplier,
}: {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  /** الزامی وقتی mode === 'edit' */
  supplier?: SupplierRow | null
}) {
  const isNewMode = mode === 'new'
  // هر دو نمونه (new/edit) همیشه mount هستند (Sheet بسته را unmount نمی‌کند)، پس id باید یکتا باشد
  const formId = `supplier-form-${mode}`
  const createMutation = useCreateSupplier()
  const updateMutation = useUpdateSupplier(supplier?.id ?? '')
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: defaultSupplierFormValues,
  })

  useEffect(() => {
    if (!open) return
    reset(
      isNewMode || !supplier
        ? defaultSupplierFormValues
        : {
            name: supplier.name,
            phone: supplier.phone,
            address: supplier.address,
            bankAccount: supplier.bankAccount,
            contactPerson: supplier.contactPerson,
            note: supplier.note,
          },
    )
  }, [open, isNewMode, supplier, reset])

  async function onSubmit(values: SupplierFormValues) {
    const payload = toSupplierPayload(values)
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
          <SheetTitle>{isNewMode ? 'تأمین‌کنندهٔ جدید' : 'ویرایش تأمین‌کننده'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>
                نام تأمین‌کننده <span className="text-destructive">*</span>
              </Label>
              <Input id={`${formId}-name`} {...register('name')} />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-phone`}>تلفن</Label>
                <Input id={`${formId}-phone`} dir="ltr" {...register('phone')} />
                <FieldError message={errors.phone?.message} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${formId}-contactPerson`}>شخص رابط</Label>
                <Input id={`${formId}-contactPerson`} {...register('contactPerson')} />
                <FieldError message={errors.contactPerson?.message} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-address`}>آدرس</Label>
              <Input id={`${formId}-address`} {...register('address')} />
              <FieldError message={errors.address?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-bankAccount`}>
                شمارهٔ شبا/حساب <span className="text-xs text-muted-foreground">(برای تسویه — دادهٔ مالی)</span>
              </Label>
              <Input id={`${formId}-bankAccount`} dir="ltr" {...register('bankAccount')} />
              <FieldError message={errors.bankAccount?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-note`}>یادداشت</Label>
              <Textarea id={`${formId}-note`} rows={3} {...register('note')} />
              <FieldError message={errors.note?.message} />
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            انصراف
          </Button>
          <Button form={formId} type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'در حال ذخیره...' : isNewMode ? 'ثبت تأمین‌کننده' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
