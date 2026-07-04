// Source: apps/mizban/app/dashboard/reception/_components/supervisor-form.tsx (الگوی فرم react-hook-form + zod)
'use client'

import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { createDepositSchema, type CreateDepositValues } from '@/lib/validations/deposit'
import { useCreateDeposit } from '@/hooks/use-deposits'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function DepositForm({ onSuccess }: { onSuccess: (deposit: { id: string; receiptNumber: number }) => void }) {
  const createMutation = useCreateDeposit()

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateDepositValues>({
    resolver: zodResolver(createDepositSchema),
    defaultValues: {
      depositorName: '',
      depositorNc: '',
      cardNumber: '',
      phone: '',
      note: '',
      items: [{ title: '', quantity: 1, note: '' }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })

  async function onSubmit(values: CreateDepositValues) {
    const res = await createMutation.mutateAsync(values)
    onSuccess(res.data)
    reset({ depositorName: '', depositorNc: '', cardNumber: '', phone: '', note: '', items: [{ title: '', quantity: 1, note: '' }] })
  }

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>ثبت قبض امانت جدید</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="depositorName">نام سپارنده <span className="text-destructive">*</span></Label>
              <Input id="depositorName" {...register('depositorName')} />
              <FieldError message={errors.depositorName?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cardNumber">شماره کارت تردد</Label>
              <Input id="cardNumber" inputMode="numeric" {...register('cardNumber')} />
              <FieldError message={errors.cardNumber?.message} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="depositorNc">کد ملی</Label>
              <Input id="depositorNc" inputMode="numeric" maxLength={10} {...register('depositorNc')} />
              <FieldError message={errors.depositorNc?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">موبایل</Label>
              <Input id="phone" dir="ltr" placeholder="09xxxxxxxxx" {...register('phone')} />
              <FieldError message={errors.phone?.message} />
            </div>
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

          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'در حال ثبت...' : 'ثبت قبض امانت'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
