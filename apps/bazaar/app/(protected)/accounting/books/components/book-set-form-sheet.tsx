// Source: apps/bazaar/app/(protected)/brands/components/brand-form-sheet.tsx (همان الگو،
// + isOfficial/note)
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
import { Switch } from '@atlas/ui'
import { Textarea } from '@atlas/ui'
import { useCreateBookSet, useUpdateBookSet } from '../hooks/use-book-sets'
import {
  defaultBookSetFormValues,
  bookSetFormSchema,
  toBookSetPayload,
  type BookSetFormValues,
} from '../lib/validation'
import type { BookSetRow } from '../types'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function BookSetFormSheet({
  mode,
  open,
  onOpenChange,
  bookSet,
}: {
  mode: 'new' | 'edit'
  open: boolean
  onOpenChange: (open: boolean) => void
  /** الزامی وقتی mode === 'edit' */
  bookSet?: BookSetRow | null
}) {
  const isNewMode = mode === 'new'
  // هر دو نمونه (new/edit) همیشه mount هستند (Sheet بسته را unmount نمی‌کند)، پس id باید یکتا باشد
  const formId = `book-set-form-${mode}`
  const createMutation = useCreateBookSet()
  const updateMutation = useUpdateBookSet(bookSet?.id ?? '')
  const isSaving = createMutation.isPending || updateMutation.isPending

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<BookSetFormValues>({
    resolver: zodResolver(bookSetFormSchema),
    defaultValues: defaultBookSetFormValues,
  })

  useEffect(() => {
    if (!open) return
    reset(
      isNewMode || !bookSet
        ? defaultBookSetFormValues
        : { code: bookSet.code, name: bookSet.name, isOfficial: bookSet.isOfficial, note: bookSet.note },
    )
  }, [open, isNewMode, bookSet, reset])

  const isOfficial = watch('isOfficial')

  async function onSubmit(values: BookSetFormValues) {
    const payload = toBookSetPayload(values)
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
          <SheetTitle>{isNewMode ? 'دفتر جدید' : 'ویرایش دفتر'}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form id={formId} onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-name`}>
                نام دفتر <span className="text-destructive">*</span>
              </Label>
              <Input id={`${formId}-name`} placeholder="دفتر رسمی ۱۴۰۵" {...register('name')} />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${formId}-code`}>
                کد دفتر <span className="text-destructive">*</span>
              </Label>
              <Input id={`${formId}-code`} placeholder="OFFICIAL-1405" {...register('code')} />
              <FieldError message={errors.code?.message} />
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <Label htmlFor={`${formId}-isOfficial`} className="cursor-pointer">
                  دفتر رسمی
                </Label>
                <p className="text-xs text-muted-foreground mt-1">
                  دفتر غیررسمی برای سطح‌بندی داخلی است — سازمان می‌تواند چند دفتر غیررسمی هم داشته باشد.
                </p>
              </div>
              <Switch
                id={`${formId}-isOfficial`}
                checked={isOfficial}
                onCheckedChange={(v) => setValue('isOfficial', v, { shouldDirty: true })}
              />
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
            {isSaving ? 'در حال ذخیره...' : isNewMode ? 'ثبت دفتر' : 'ذخیره'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
