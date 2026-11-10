// فیلد کنترل‌شدهٔ تصویر کالا — کارت ۱۴. انتخاب/پیش‌نمایش/جایگزینی/حذف، بدون کتابخانهٔ
// drag-and-drop (خودِ کارت). کارت ۱۳ این کامپوننت را فقط در فرم کالا جا می‌دهد؛ تمام
// منطق آپلود/حذف این‌جاست و از دو route کارت ۱۴ استفاده می‌کند.
'use client'

import { useRef, useState } from 'react'
import { Button, KeenIcon, Label } from '@atlas/ui'
import { toast } from 'sonner'

const MAX_IMAGE_BYTES = 2 * 1024 * 1024 // باید با apps/bazaar/lib/images/upload-image.server.ts یکی بماند
const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']

interface ProductImageFieldProps {
  /** کالا باید از قبل ذخیره شده باشد — هر دو route زیر مسیر `/api/products/[id]/image`اند. */
  productId: string
  imageKey: string | null
  onChange: (imageKey: string | null) => void
}

export function ProductImageField({ productId, imageKey, onChange }: ProductImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const previewUrl = imageKey ? `/api/files/${imageKey}` : null

  async function handleFile(file: File | undefined) {
    if (!file) return

    if (!ACCEPTED_TYPES.includes(file.type)) {
      toast.error('فرمت تصویر باید PNG، JPEG یا WebP باشد')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('حجم تصویر نباید بیشتر از ۲ مگابایت باشد')
      return
    }

    const formData = new FormData()
    formData.append('file', file)

    setBusy(true)
    try {
      const res = await fetch(`/api/products/${productId}/image`, { method: 'POST', body: formData })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json?.error ?? 'خطا در آپلود تصویر')
      onChange(json.data.imageKey as string)
      toast.success('تصویر کالا ذخیره شد')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'خطا در آپلود تصویر')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function handleRemove() {
    setBusy(true)
    try {
      const res = await fetch(`/api/products/${productId}/image`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json?.error ?? 'خطا در حذف تصویر')
      onChange(null)
      toast.success('تصویر کالا حذف شد')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'خطا در حذف تصویر')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2">
      <Label>تصویر کالا</Label>
      <div className="flex items-center gap-4">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- نشست‌دار (/api/files)، next/image هدر کوکی نمی‌فرستد
          <img src={previewUrl} alt="تصویر کالا" className="size-20 rounded-md border object-cover" />
        ) : (
          <div className="size-20 rounded-md border flex items-center justify-center text-muted-foreground">
            <KeenIcon icon="picture" className="size-6" />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
            disabled={busy}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <KeenIcon icon="picture" className="size-4 me-2" />
            {imageKey ? 'تغییر تصویر' : 'انتخاب تصویر'}
          </Button>
          {imageKey && (
            <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={handleRemove}>
              <KeenIcon icon="trash" className="size-4 me-2" />
              حذف تصویر
            </Button>
          )}
          <p className="text-xs text-muted-foreground">PNG، JPEG یا WebP — حداکثر ۲ مگابایت</p>
        </div>
      </div>
    </div>
  )
}
