// Source: apps/mizban/app/dashboard/tenants/_components/tenant-form-dialog.tsx (الگوی Dialog + react-hook-form)
'use client'

import { useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { UserAvatar } from '@/bonyad/components/ui/user-avatar'
import { createDepositSchema, type CreateDepositValues } from '@/bonyad/lib/hosting/validations/deposit'
import { useCreateDeposit, type PresentPerson } from '@/bonyad/hooks/use-deposits'
import { GuestLookupCombobox } from './guest-lookup-combobox'

const defaultValues: CreateDepositValues = {
  personId: '',
  note: '',
  items: [{ title: '', quantity: 1, note: '' }],
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function DepositFormDialog({
  open,
  onOpenChange,
  groupId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** وقتی مقداردهی شود، انتخاب سپارنده فقط بین اعضای همین گروه ممکن است (صفحه‌ی جزئیات گروه). */
  groupId?: string
}) {
  const [selectedPerson, setSelectedPerson] = useState<PresentPerson | null>(null)
  const createMutation = useCreateDeposit()

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<CreateDepositValues>({
    resolver: zodResolver(createDepositSchema),
    defaultValues,
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })

  const [prevOpen, setPrevOpen] = useState(open)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      reset(defaultValues)
      setSelectedPerson(null)
    }
  }

  function handleSelectPerson(person: PresentPerson) {
    setSelectedPerson(person)
    setValue('personId', person.id, { shouldValidate: true })
  }

  function handleChangePerson() {
    setSelectedPerson(null)
    setValue('personId', '', { shouldValidate: true })
  }

  async function onSubmit(values: CreateDepositValues) {
    await createMutation.mutateAsync(values)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>ثبت امانت جدید</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <form id="deposit-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label>میهمان (سپارنده) <span className="text-destructive">*</span></Label>
              {selectedPerson ? (
                <div className="flex items-center justify-between rounded-md border border-border p-3">
                  <div className="flex items-center gap-2.5">
                    <UserAvatar name={`${selectedPerson.firstName} ${selectedPerson.lastName}`} size="sm" />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">
                        {selectedPerson.firstName} {selectedPerson.lastName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {[
                          selectedPerson.nationalCode ? `کد ملی ${selectedPerson.nationalCode}` : null,
                          selectedPerson.card ? `کارت #${selectedPerson.card.number}` : null,
                          selectedPerson.mobile ?? null,
                          `گروه #${selectedPerson.group.code}`,
                        ]
                          .filter(Boolean)
                          .join(' | ')}
                      </span>
                    </div>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={handleChangePerson}>
                    <KeenIcon icon="arrows-circle" className="me-1 text-xs" />
                    تغییر
                  </Button>
                </div>
              ) : (
                <GuestLookupCombobox onSelect={handleSelectPerson} groupId={groupId} />
              )}
              <FieldError message={errors.personId?.message} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>اقلام امانت <span className="text-destructive">*</span></Label>
                <Button type="button" variant="outline" size="sm" onClick={() => append({ title: '', quantity: 1, note: '' })}>
                  <KeenIcon icon="plus" className="me-1 text-xs" />
                  افزودن قلم
                </Button>
              </div>
              <FieldError message={errors.items?.message as string | undefined} />

              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex items-start gap-2 rounded-md border border-border p-3">
                    <div className="flex-1 space-y-1.5">
                      <Label htmlFor={`items.${index}.title`}>عنوان</Label>
                      <Input id={`items.${index}.title`} {...register(`items.${index}.title` as const)} />
                      <FieldError message={errors.items?.[index]?.title?.message} />
                    </div>
                    <div className="w-24 space-y-1.5">
                      <Label htmlFor={`items.${index}.quantity`}>تعداد</Label>
                      <Input
                        id={`items.${index}.quantity`}
                        type="number"
                        min={1}
                        {...register(`items.${index}.quantity` as const, { valueAsNumber: true })}
                      />
                      <FieldError message={errors.items?.[index]?.quantity?.message} />
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <Label htmlFor={`items.${index}.note`}>توضیح</Label>
                      <Input id={`items.${index}.note`} {...register(`items.${index}.note` as const)} />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-6"
                      disabled={fields.length === 1}
                      onClick={() => remove(index)}
                    >
                      <KeenIcon icon="trash" className="text-xs" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="note">توضیحات قبض</Label>
              <Input id="note" {...register('note')} />
            </div>
          </form>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={createMutation.isPending}>
            انصراف
          </Button>
          <Button form="deposit-form" type="submit" variant="primary" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'در حال ثبت...' : 'ثبت قبض امانت'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
