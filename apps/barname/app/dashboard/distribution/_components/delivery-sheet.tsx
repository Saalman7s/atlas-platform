// Source: `Sheet` from `@atlas/ui` (`docs/core/AGENT_TEMPLATE.md` — "Sheet side=left برای
// فرم‌ها") + the open-state shape of apps/etebar/app/dashboard/contracts/_components/
// contracts-table.tsx (a single `useState`, `null` meaning closed, driving `onOpenChange`).
//
// `SignaturePad` is card 4's (`@atlas/ui`, `packages/core/ui/components/ui/signature-pad.tsx`) —
// pointer-event based already, nothing re-implemented here for the tablet (DECISIONS.md §ت۹).
// The cargo photo is a plain `<input type="file" accept="image/*" capture="environment">`, not
// `useFileUpload`/`useS3FileUpload` from `@atlas/ui`: both of those upload straight to S3 from
// the client, and uploads here must go through `putPhoto` on the server (card 6) — never
// the raw S3 package in this app.
'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
  SheetClose,
  Input,
  Label,
  Button,
  SignaturePad,
} from '@atlas/ui'
import type { DistributionWaybill } from './distribution-list'
import { deliveryFormSchema, type DeliveryFormValues } from './delivery-schema'
import { submitQueueable } from '@/lib/offline/submit'

const MAX_PHOTO_SIZE = 10 * 1024 * 1024

interface DeliverySheetProps {
  open: boolean
  waybill: DistributionWaybill | null
  onOpenChange: (open: boolean) => void
}

export function DeliverySheet({ open, waybill, onOpenChange }: DeliverySheetProps) {
  const router = useRouter()
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  // کارت ۲۱: `delivery-schema.ts` کارت ۲۲ این فیلد را «آماده برای صف آفلاین» اضافه کرده
  // (اختیاری، کلید بی‌تکراری هنوز `Delivery.waybillId @unique` است، نه این) — یک مقدار تازه
  // به ازای هر بارنامه/هر ثبت دوباره، مثل `waybill-form.tsx`.
  const [clientUuid, setClientUuid] = useState(() => crypto.randomUUID())

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DeliveryFormValues>({
    resolver: zodResolver(deliveryFormSchema),
    defaultValues: { waybillId: '', receiverName: '', receiverNationalCode: '', receiverPhone: '' },
  })

  // یک بارنامه‌ی تازه = فرم تازه؛ هیچ مقدار باقیمانده از ثبت قبلی روی بارنامه‌ی بعدی نماند.
  useEffect(() => {
    if (waybill) {
      reset({
        waybillId: waybill.id,
        receiverName: waybill.receiverName,
        receiverNationalCode: '',
        receiverPhone: waybill.receiverPhone,
      })
      setSignatureDataUrl(null)
      setPhoto(null)
      setPhotoError(null)
      setClientUuid(crypto.randomUUID())
    }
  }, [waybill, reset])

  const submitDelivery = useMutation({
    // Card 33 (BRB-M3): without `'always'`, React Query's default `networkMode: 'online'` pauses
    // this mutation while offline and never calls `mutationFn` — `submitQueueable`'s own offline
    // branch (packages/core/offline/src/submit.ts) is what has to run instead.
    networkMode: 'always',
    mutationFn: (values: DeliveryFormValues) => {
      const body = new FormData()
      body.set('waybillId', values.waybillId)
      body.set('clientUuid', clientUuid)
      body.set('receiverName', values.receiverName)
      if (values.receiverNationalCode) body.set('receiverNationalCode', values.receiverNationalCode)
      body.set('receiverPhone', values.receiverPhone)
      if (signatureDataUrl) body.set('signatureDataUrl', signatureDataUrl)
      if (photo) body.set('photo', photo)

      return submitQueueable<{ id: string }>('/api/deliveries', { method: 'POST', body })
    },
    onSuccess: (result) => {
      if (result.queued) {
        toast.message('در صف ارسال — پس از وصل‌شدن خودکار ارسال می‌شود')
        onOpenChange(false)
        return
      }
      toast.success('تحویل با موفقیت ثبت شد')
      onOpenChange(false)
      router.refresh()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  function onPhotoChange(file: File | null) {
    if (file && file.size > MAX_PHOTO_SIZE) {
      setPhotoError('حجم عکس نباید بیشتر از ۱۰ مگابایت باشد')
      setPhoto(null)
      return
    }
    setPhotoError(null)
    setPhoto(file)
  }

  const busy = isSubmitting || submitDelivery.isPending

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-md w-full">
        <SheetHeader>
          <SheetTitle>ثبت تحویل — بارنامه {waybill?.number}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form
            id="delivery-form"
            className="space-y-5"
            onSubmit={handleSubmit((values) => submitDelivery.mutate(values))}
          >
            <div>
              <Label htmlFor="receiverName">
                نام تحویل‌گیرنده <span className="text-destructive">*</span>
              </Label>
              <Input id="receiverName" {...register('receiverName')} className="mt-1" />
              {errors.receiverName && (
                <p className="text-destructive text-xs mt-1">{errors.receiverName.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="receiverPhone">
                شماره تماس تحویل‌گیرنده <span className="text-destructive">*</span>
              </Label>
              <Input id="receiverPhone" dir="ltr" {...register('receiverPhone')} className="mt-1" />
              {errors.receiverPhone && (
                <p className="text-destructive text-xs mt-1">{errors.receiverPhone.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="receiverNationalCode">کد ملی تحویل‌گیرنده</Label>
              <Input
                id="receiverNationalCode"
                dir="ltr"
                {...register('receiverNationalCode')}
                className="mt-1"
              />
              {errors.receiverNationalCode && (
                <p className="text-destructive text-xs mt-1">{errors.receiverNationalCode.message}</p>
              )}
            </div>
            <div>
              <Label>عکس بار</Label>
              <Input
                type="file"
                accept="image/*"
                capture="environment"
                className="mt-1"
                onChange={(e) => onPhotoChange(e.target.files?.[0] ?? null)}
              />
              {photoError && <p className="text-destructive text-xs mt-1">{photoError}</p>}
            </div>
            <div>
              <Label>امضای تحویل‌گیرنده</Label>
              <SignaturePad value={signatureDataUrl} onChange={setSignatureDataUrl} height={180} className="mt-1" />
              {/* بند ۱۲ پیشنهاد فنی — این امضا شاهد تحویل است، نه امضای الکترونیکی مطمئن. */}
              <p className="text-xs text-muted-foreground mt-1">
                این امضا صرفاً شاهد تحویل است و امضای الکترونیکی به معنای قانون تجارت الکترونیکی نیست.
              </p>
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <SheetClose asChild>
            <Button variant="outline" size="lg" className="min-h-11" disabled={busy}>
              انصراف
            </Button>
          </SheetClose>
          <Button type="submit" form="delivery-form" size="lg" className="min-h-11" disabled={busy}>
            {busy ? 'در حال ثبت…' : 'ثبت تحویل'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
