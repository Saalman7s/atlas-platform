// ورودی همیشه-فوکوس برای بارکدخوان HID: هر بارکدخوان USB/بلوتوث خودش را کیبورد معرفی
// می‌کند و رشته + Enter «تایپ» می‌کند، پس یک <input> ساده با onKeyDown روی Enter کافی است.
'use client'

import { useEffect, useRef, useState } from 'react'
import { Input, KeenIcon } from '@atlas/ui'

interface BarcodeScannerInputProps {
  onScan: (barcode: string) => void
  disabled?: boolean
  errorMessage?: string | null
}

export function BarcodeScannerInput({ onScan, disabled, errorMessage }: BarcodeScannerInputProps) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // خطای «یافت نشد» با تأخیر (بعد از پاسخ شبکه) می‌رسد و ممکن است ری‌رندر فوکوس را جابه‌جا کند —
  // این افکت مطمئن می‌شود بعد از هر خطا، اپراتور بدون کلیک اضافه بلافاصله می‌تواند بارکد بعدی را بزند
  useEffect(() => {
    if (errorMessage) inputRef.current?.focus()
  }, [errorMessage])

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative">
        <KeenIcon
          icon="barcode"
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 size-4 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          variant="lg"
          value={value}
          disabled={disabled}
          placeholder="بارکد را اسکن یا تایپ کنید و Enter بزنید"
          className="ps-9"
          autoFocus
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            const trimmed = value.trim()
            if (trimmed) onScan(trimmed)
            setValue('')
            requestAnimationFrame(() => inputRef.current?.focus())
          }}
        />
      </div>
      {errorMessage && <span className="text-xs text-destructive">{errorMessage}</span>}
    </div>
  )
}
