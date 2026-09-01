// ورودی همیشه-فوکوس برای بارکدخوان HID: هر بارکدخوان USB/بلوتوث خودش را کیبورد معرفی
// می‌کند و رشته + Enter «تایپ» می‌کند، پس یک <input> ساده با onKeyDown روی Enter کافی است.
//
// ⚠️ این فیلد عمداً هنگام در-جریان-بودن استعلام disabled نمی‌شود. یک بار شد و باگ واقعی
// داد: مرورگر با disabled شدنِ عنصر، فوکوس را به <body> می‌برد و بعد از برگشت پاسخ هیچ
// چیز آن را برنمی‌گرداند، پس اپراتور باید برای هر کالا دوباره کلیک می‌کرد. بدتر این‌که
// بارکدخوان در همان چند صد میلی‌ثانیه دارد کالای بعدی را «تایپ» می‌کند و آن کلیدها هم
// گم می‌شدند. به‌جای disabled، در حال استعلام فقط یک نشانگر چرخان نشان داده می‌شود.
//
// یک فیلد برای هر دو کار: بارکد فقط عددی است (بارکدخوان همیشه رقم می‌فرستد + Enter)،
// جست‌وجوی نام همیشه حرف دارد — پس تشخیص خودکار با regex کافی است، دو فیلد لازم نیست.
// فهرست نتایج جست‌وجو زیر همین فیلد باز می‌شود (سبک Metronic: کارت با آیکون، وضعیت بارکد،
// قیمت) — Source: vendor/metronic/.../store-client/components/sheets/cart-sheet.tsx (آیتم‌ها)
'use client'

import { useEffect, useRef } from 'react'
import { Badge, Input, KeenIcon, ScrollArea } from '@atlas/ui'
import { useDebouncedSearch } from '../../products/hooks/use-debounced-search'
import { useNoBarcodeProductSearch } from '../hooks/use-pos'
import { formatToman } from '../../products/lib/format'
import type { NoBarcodeProduct } from '../types'

const isNumeric = (s: string) => /^\d+$/.test(s.trim())

interface BarcodeScannerInputProps {
  onScan: (barcode: string) => void
  /**
   * اختیاری — فقط صفحهٔ فروش نیاز به جست‌وجوی نام دارد. صفحه‌های تخصیص بارکد/ثبت
   * سریع کالای جدید هنوز موجود نیست که با نام جست‌وجو شود، پس این‌ها فقط بارکد را
   * می‌گیرند و حالت جست‌وجو در آن‌ها اصلاً فعال نمی‌شود.
   */
  onSelectProduct?: (product: NoBarcodeProduct) => void
  /** فقط برای حالت‌های واقعاً مسدود (مثل نبودِ شیفت باز) — نه برای در-جریان-بودن استعلام */
  disabled?: boolean
  /** در حال استعلام بارکد: فقط نشانگر، بدون از دست رفتن فوکوس */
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
  onSelectProduct,
  disabled,
  pending,
  errorMessage,
  refocusKey,
}: BarcodeScannerInputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const { search, debouncedSearch, setSearch, resetSearch } = useDebouncedSearch()

  const isSearchMode = Boolean(onSelectProduct) && search.trim().length > 0 && !isNumeric(search)
  const { data, isFetching } = useNoBarcodeProductSearch(isSearchMode ? debouncedSearch : '')
  const results = isSearchMode ? (data?.data ?? []) : []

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

  function handleSelect(product: NoBarcodeProduct) {
    onSelectProduct?.(product)
    resetSearch()
    requestAnimationFrame(() => inputRef.current?.focus())
  }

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
          value={search}
          disabled={disabled}
          placeholder={
            onSelectProduct
              ? 'بارکد را اسکن کنید یا نام کالا را تایپ کنید...'
              : 'بارکد را اسکن یا تایپ کنید و Enter بزنید'
          }
          className="ps-9 pe-9"
          autoFocus
          data-testid="pos-barcode-input"
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault()
            const trimmed = search.trim()
            if (!trimmed) return
            // فقط بارکدِ عددی با Enter ثبت می‌شود؛ نتیجهٔ جست‌وجوی نام با کلیک انتخاب می‌شود
            if (isNumeric(trimmed)) {
              resetSearch()
              onScan(trimmed)
            }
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

      {isSearchMode && (
        <div className="rounded-md border border-border bg-popover shadow-md shadow-black/5 overflow-hidden">
          {isFetching ? (
            <div className="py-6 text-center text-sm text-muted-foreground">در حال جست‌وجو...</div>
          ) : results.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">کالایی با این نام یافت نشد</div>
          ) : (
            <ScrollArea className="max-h-72">
              <div className="p-1.5 space-y-0.5">
                {results.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => handleSelect(product)}
                    className="w-full flex items-center gap-3 rounded-md px-2.5 py-2 text-start hover:bg-accent transition-colors"
                  >
                    <div className="flex items-center justify-center shrink-0 size-9 rounded-md bg-accent/50">
                      <KeenIcon icon="basket" className="size-4 text-muted-foreground" />
                    </div>
                    <div className="flex min-w-0 grow flex-col">
                      <span className="truncate text-sm font-medium text-foreground">{product.name}</span>
                      <span className="flex items-center gap-1.5">
                        <span className="text-xs text-muted-foreground font-mono" dir="ltr">
                          {product.sku}
                        </span>
                        {product.noBarcode ? (
                          <Badge variant="secondary" appearance="light" size="sm">بدون بارکد</Badge>
                        ) : !product.hasBarcode ? (
                          <Badge variant="warning" appearance="light" size="sm">بارکد ثبت نشده</Badge>
                        ) : null}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs font-mono text-muted-foreground">
                      {formatToman(product.price)}
                    </span>
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      )}
    </div>
  )
}
