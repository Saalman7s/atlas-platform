'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { PhotoCaptureDialog } from './photo-capture-dialog'

/** فیلد اختیاری عکس فرد در فرم پذیرش؛ عکس تا ثبت نهایی فرد فقط در state محلی (data URL) نگه داشته می‌شود. */
export function PersonPhotoField({
  value,
  onChange,
}: {
  value: string | null
  onChange: (dataUrl: string | null) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="flex items-center gap-3">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="عکس فرد" className="size-16 rounded-md object-cover border border-border" />
      ) : (
        <div className="size-16 rounded-md border border-dashed border-border flex items-center justify-center text-muted-foreground">
          <KeenIcon icon="user" className="text-lg" />
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
          <KeenIcon icon="camera" className="me-1 text-xs" />
          {value ? 'گرفتن مجدد عکس' : 'گرفتن عکس با دوربین'}
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            حذف عکس
          </Button>
        )}
      </div>
      <PhotoCaptureDialog open={open} onOpenChange={setOpen} onCaptured={(dataUrl) => onChange(dataUrl)} />
    </div>
  )
}
