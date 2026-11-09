// Source: apps/etebar/app/dashboard/suppliers/_components/supplier-form.tsx:1-45
// (`useForm`+`zodResolver`+`defaultValues` shape, `onSubmit` → mutate → `router.push`), adapted
// to `Waybill` fields (card 7). Destination branch uses a plain `Select` (@atlas/ui), not
// `ProvinceCitySelect` — cities here are `City` rows seeded per carrier, not the shared province
// list that component reads.
'use client'

import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { waybillFormSchema, type WaybillFormInput, type WaybillFormValues } from './waybill-schema'
import {
  Input,
  Label,
  Button,
  KeenIcon,
  Textarea,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'

export interface WaybillBranchOption {
  id: string
  name: string
  city: { name: string }
}

interface WaybillFormProps {
  branches: WaybillBranchOption[]
}

export function WaybillForm({ branches }: WaybillFormProps) {
  const router = useRouter()

  // یک `clientUuid` در عمر این نمونه‌ی فرم — نه هر submit، نه هر کلید. تلاش دوباره‌ی یک
  // ارسال ناموفق باید همین مقدار را دوباره بفرستد (کارت ۱۶: بی‌تکراری صف آفلاین روی همین
  // کلید سوار است)، پس هرگز اینجا دوباره ساخته نمی‌شود — فقط وقتی کاربر به صفحه برمی‌گردد
  // (remount) نمونه‌ی تازه و `clientUuid` تازه می‌گیرد.
  const [clientUuid] = useState(() => crypto.randomUUID())

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<WaybillFormInput, unknown, WaybillFormValues>({
    resolver: zodResolver(waybillFormSchema),
    defaultValues: {
      destBranchId: '',
      senderName: '',
      senderPhone: '',
      receiverName: '',
      receiverPhone: '',
      cargoDescription: '',
      pieces: 1,
      amount: 0,
      freightMode: 'PREPAID',
    },
  })

  const createWaybill = useMutation({
    mutationFn: async (values: WaybillFormValues) => {
      const res = await fetch('/api/waybills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, clientUuid }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'ثبت بارنامه ناموفق بود')
      return json.data as { id: string }
    },
    onSuccess: (data) => {
      toast.success('بارنامه با موفقیت ثبت شد')
      router.push(`/dashboard/issue/${data.id}/print`)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })

  const onSubmit = (values: WaybillFormValues) => {
    createWaybill.mutate(values)
  }

  const busy = isSubmitting || createWaybill.isPending

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeenIcon icon="delivery" className="text-primary" />
            مشخصات بار و مقصد
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <Label>
              شعبه‌ی مقصد <span className="text-destructive">*</span>
            </Label>
            <Controller
              name="destBranchId"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className={errors.destBranchId ? 'border-destructive mt-1' : 'mt-1'}>
                    <SelectValue placeholder="شعبه‌ی مقصد را انتخاب کنید…" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name} — {b.city.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.destBranchId && <p className="text-destructive text-xs mt-1">{errors.destBranchId.message}</p>}
          </div>
          <div>
            <Label htmlFor="freightMode">
              نحوه‌ی پرداخت کرایه <span className="text-destructive">*</span>
            </Label>
            <Controller
              name="freightMode"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PREPAID">پیش‌کرایه (در مبدأ تسویه می‌شود)</SelectItem>
                    <SelectItem value="COLLECT">پس‌کرایه (در مقصد وصول می‌شود)</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="cargoDescription">
              شرح بار <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="cargoDescription"
              {...register('cargoDescription')}
              rows={2}
              placeholder="شرح محموله…"
              className="mt-1"
            />
            {errors.cargoDescription && (
              <p className="text-destructive text-xs mt-1">{errors.cargoDescription.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="pieces">
              تعداد بسته <span className="text-destructive">*</span>
            </Label>
            <Input
              id="pieces"
              type="number"
              min={1}
              step={1}
              dir="ltr"
              {...register('pieces')}
              className="mt-1"
            />
            {errors.pieces && <p className="text-destructive text-xs mt-1">{errors.pieces.message}</p>}
          </div>
          <div>
            <Label htmlFor="amount">
              کرایه (ریال) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="amount"
              type="number"
              min={0}
              step={1000}
              dir="ltr"
              {...register('amount')}
              className="mt-1"
            />
            {errors.amount && <p className="text-destructive text-xs mt-1">{errors.amount.message}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeenIcon icon="user" className="text-info" />
            فرستنده
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <Label htmlFor="senderName">
              نام فرستنده <span className="text-destructive">*</span>
            </Label>
            <Input id="senderName" {...register('senderName')} placeholder="نام و نام خانوادگی" className="mt-1" />
            {errors.senderName && <p className="text-destructive text-xs mt-1">{errors.senderName.message}</p>}
          </div>
          <div>
            <Label htmlFor="senderPhone">
              تلفن فرستنده <span className="text-destructive">*</span>
            </Label>
            <Input
              id="senderPhone"
              {...register('senderPhone')}
              placeholder="۰۹XXXXXXXXX"
              dir="ltr"
              inputMode="numeric"
              className="mt-1"
            />
            {errors.senderPhone && <p className="text-destructive text-xs mt-1">{errors.senderPhone.message}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeenIcon icon="user" className="text-info" />
            گیرنده
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <Label htmlFor="receiverName">
              نام گیرنده <span className="text-destructive">*</span>
            </Label>
            <Input id="receiverName" {...register('receiverName')} placeholder="نام و نام خانوادگی" className="mt-1" />
            {errors.receiverName && <p className="text-destructive text-xs mt-1">{errors.receiverName.message}</p>}
          </div>
          <div>
            <Label htmlFor="receiverPhone">
              تلفن گیرنده <span className="text-destructive">*</span>
            </Label>
            <Input
              id="receiverPhone"
              {...register('receiverPhone')}
              placeholder="۰۹XXXXXXXXX"
              dir="ltr"
              inputMode="numeric"
              className="mt-1"
            />
            {errors.receiverPhone && (
              <p className="text-destructive text-xs mt-1">{errors.receiverPhone.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin me-2" />
              در حال ثبت…
            </>
          ) : (
            <>
              <KeenIcon icon="check" className="me-1" />
              صدور بارنامه
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
