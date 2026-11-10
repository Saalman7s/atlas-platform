// Same sheet shape as `delivery-sheet.tsx` (`Sheet` from `@atlas/ui` +
// apps/etebar/app/dashboard/contracts/_components/contracts-table.tsx's open-state pattern).
// Multi-file: plain `<input type="file" multiple>`, uploaded through `putPhoto` per file
// (card 6) — never the raw S3 package directly, same reasoning as the delivery sheet's photo field.
'use client'

import { useEffect, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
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
  Textarea,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import type { DistributionWaybill } from './distribution-list'
import {
  discrepancyFormSchema,
  type DiscrepancyFormInput,
  type DiscrepancyFormValues,
} from './discrepancy-schema'
import { submitQueueable } from '@/lib/offline/submit'

const MAX_PHOTO_SIZE = 10 * 1024 * 1024
const MAX_PHOTOS = 6

interface DiscrepancySheetProps {
  open: boolean
  waybill: DistributionWaybill | null
  onOpenChange: (open: boolean) => void
}

export function DiscrepancySheet({ open, waybill, onOpenChange }: DiscrepancySheetProps) {
  const router = useRouter()
  const [photos, setPhotos] = useState<File[]>([])
  const [photoError, setPhotoError] = useState<string | null>(null)
  // کارت ۲۵: `Discrepancy.clientUuid` تازه بی‌تکرار شد — یک مقدار تازه به ازای هر بارنامه/هر
  // ثبت دوباره، عیناً منطق `delivery-sheet.tsx`.
  const [clientUuid, setClientUuid] = useState(() => crypto.randomUUID())

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DiscrepancyFormInput, unknown, DiscrepancyFormValues>({
    resolver: zodResolver(discrepancyFormSchema),
    defaultValues: { waybillId: '', kind: 'SHORTAGE', count: 1, description: '' },
  })

  useEffect(() => {
    if (waybill) {
      reset({ waybillId: waybill.id, kind: 'SHORTAGE', count: 1, description: '' })
      setPhotos([])
      setPhotoError(null)
      setClientUuid(crypto.randomUUID())
    }
  }, [waybill, reset])

  const submitDiscrepancy = useMutation({
    // Card 33 (BRB-M3): without `'always'`, React Query's default `networkMode: 'online'` pauses
    // this mutation while offline and never calls `mutationFn` — `submitQueueable`'s own offline
    // branch (packages/core/offline/src/submit.ts) is what has to run instead.
    networkMode: 'always',
    mutationFn: (values: DiscrepancyFormValues) => {
      const body = new FormData()
      body.set('waybillId', values.waybillId)
      body.set('clientUuid', clientUuid)
      body.set('kind', values.kind)
      body.set('count', String(values.count))
      if (values.description) body.set('description', values.description)
      for (const file of photos) body.append('photos', file)
      // کارت ۲۵: کلید افزوده شد.

      return submitQueueable<{ id: string }>('/api/discrepancies', { method: 'POST', body })
    },
    onSuccess: (result) => {
      if (result.queued) {
        toast.message('در صف ارسال — پس از وصل‌شدن خودکار ارسال می‌شود')
        onOpenChange(false)
        return
      }
      toast.success('مغایرت با موفقیت ثبت شد')
      onOpenChange(false)
      router.refresh()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  function onPhotosChange(files: FileList | null) {
    const list = files ? Array.from(files) : []
    if (list.length > MAX_PHOTOS) {
      setPhotoError(`حداکثر ${MAX_PHOTOS} عکس قابل پیوست است`)
      setPhotos([])
      return
    }
    if (list.some((f) => f.size > MAX_PHOTO_SIZE)) {
      setPhotoError('حجم هر عکس نباید بیشتر از ۱۰ مگابایت باشد')
      setPhotos([])
      return
    }
    setPhotoError(null)
    setPhotos(list)
  }

  const busy = isSubmitting || submitDiscrepancy.isPending

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="sm:max-w-md w-full">
        <SheetHeader>
          <SheetTitle>ثبت کسری/مفقودی — بارنامه {waybill?.number}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          <form
            id="discrepancy-form"
            className="space-y-5"
            onSubmit={handleSubmit((values) => submitDiscrepancy.mutate(values))}
          >
            <div>
              <Label>
                نوع مغایرت <span className="text-destructive">*</span>
              </Label>
              <Controller
                name="kind"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SHORTAGE">کسری</SelectItem>
                      <SelectItem value="LOST">مفقودی</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div>
              <Label htmlFor="count">
                تعداد <span className="text-destructive">*</span>
              </Label>
              <Input id="count" type="number" min={1} step={1} dir="ltr" {...register('count')} className="mt-1" />
              {errors.count && <p className="text-destructive text-xs mt-1">{errors.count.message}</p>}
            </div>
            <div>
              <Label htmlFor="description">توضیح</Label>
              <Textarea id="description" rows={3} {...register('description')} className="mt-1" />
              {errors.description && (
                <p className="text-destructive text-xs mt-1">{errors.description.message}</p>
              )}
            </div>
            <div>
              <Label>عکس‌ها</Label>
              <Input
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                className="mt-1"
                onChange={(e) => onPhotosChange(e.target.files)}
              />
              {photoError && <p className="text-destructive text-xs mt-1">{photoError}</p>}
            </div>
          </form>
        </SheetBody>
        <SheetFooter>
          <SheetClose asChild>
            <Button variant="outline" size="lg" className="min-h-11" disabled={busy}>
              انصراف
            </Button>
          </SheetClose>
          <Button type="submit" form="discrepancy-form" size="lg" className="min-h-11" disabled={busy}>
            {busy ? 'در حال ثبت…' : 'ثبت مغایرت'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
