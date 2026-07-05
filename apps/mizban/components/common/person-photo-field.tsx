'use client'

import { useRef, useState } from 'react'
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
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onChange(reader.result as string)
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="عکس فرد" className="size-24 rounded-md object-cover border border-border" />
      ) : (
        <div className="size-24 rounded-md border border-dashed border-border flex items-center justify-center text-muted-foreground">
          <KeenIcon icon="user" className="text-2xl" />
        </div>
      )}
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
          <KeenIcon icon="camera" className="me-1 text-xs" />
          {value ? 'گرفتن مجدد عکس' : 'گرفتن عکس با دوربین'}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
          <KeenIcon icon="cloud-add" className="me-1 text-xs" />
          بارگذاری تصویر
        </Button>
      </div>
      {value && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
          حذف عکس
        </Button>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
      <PhotoCaptureDialog open={open} onOpenChange={setOpen} onCaptured={(dataUrl) => onChange(dataUrl)} />
    </div>
  )
}
