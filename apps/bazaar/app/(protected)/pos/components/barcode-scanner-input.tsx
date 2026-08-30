// ورودی همیشه-فوکوس برای بارکدخوان HID: هر بارکدخوان USB/بلوتوث خودش را کیبورد معرفی
// می‌کند و رشته + Enter «تایپ» می‌کند، پس یک <input> ساده با onKeyDown روی Enter کافی است.
//
// ⚠️ این فیلد عمداً هنگام در-جریان-بودن استعلام disabled نمی‌شود. یک بار شد و باگ واقعی
// داد: مرورگر با disabled شدنِ عنصر، فوکوس را به <body> می‌برد و بعد از برگشت پاسخ هیچ
// چیز آن را برنمی‌گرداند، پس اپراتور باید برای هر کالا دوباره کلیک می‌کرد. بدتر این‌که
// بارکدخوان در همان چند صد میلی‌ثانیه دارد کالای بعدی را «تایپ» می‌کند و آن کلیدها هم
// گم می‌شدند. به‌جای disabled، در حال استعلام فقط یک نشانگر چرخان نشان داده می‌شود.
'use client'

import { useEffect, useRef, useState } from 'react'
import { Input, KeenIcon } from '@atlas/ui'

interface BarcodeScannerInputProps {
  onScan: (barcode: string) => void
  /** فقط برای حالت‌های واقعاً مسدود (مثل نبودِ شیفت باز) — نه برای در-جریان-بودن استعلام */
  disabled?: boolean
  /** در حال استعلام: فقط نشانگر، بدون از دست رفتن فوکوس */
  pending?: boolean
  errorMessage?: string | null
  /**
   * هر بار که مقدارش عوض شود فوکوس به این فیلد برمی‌گردد. صفحهٔ فروش بعد از هر اسکن
   * (موفق یا ناموفق) و بعد از بستن دیالوگ‌ها آن را زیاد می‌کند.
   */
  refocusKey?: number
}

export function BarcodeScannerInput({
  onScan,
  disabled,
  pending,
  errorMessage,
  refocusKey,
}: BarcodeScannerInputProps) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!disabled) inputRef.current?.focus()
  }, [disabled])

  // بعد از هر اسکن (موفق یا ناموفق) و هر بار که صفحه صریحاً فوکوس را برمی‌گرداند
  useEffect(() => {
    if (refocusKey === undefined) return
    if (disabled) return
    // یک فریم صبر می‌کنیم تا ری‌رندرِ ناشی از افزوده‌شدن ردیف سبد تمام شده باشد
    const id = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(id)
  }, [refocusKey, disabled])

  useEffect(() => {
    if (errorMessage && !disabled) inputRef.current?.focus()
  }, [errorMessage, disabled])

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
          className="ps-9 pe-9"
          autoFocus
          data-testid="pos-barcode-input"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            const trimmed = value.trim()
            setValue('')
            if (trimmed) onScan(trimmed)
          }}
        />
        {pending && (
          <span
            aria-hidden
            className="absolute top-1/2 -translate-y-1/2 end-3 size-4 rounded-full border-2 border-muted-foreground/30 border-t-primary animate-spin"
          />
        )}
      </div>
      {errorMessage && <span className="text-xs text-destructive">{errorMessage}</span>}
    </div>
  )
}
