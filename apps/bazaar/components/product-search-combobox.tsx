// جست‌وجوی کالا — کامپوننت مشترک برای سند تولید (ورودی/خروجی)، ترکیب محصول، و فاکتور
// خرید. قبلاً هرکدام یک نسخهٔ تقریباً یکسان از دیباونس + فهرست کشویی داشتند.
//
// 🔴 `endpoint` عمداً **prop** است، نه ثابت. سه مسیر جست‌وجوی کالا در بازار هستند و شکل
// دادهٔ برگشتی‌شان فرق دارد چون سطح دسترسی‌شان فرق دارد:
//   • `/api/pos/product-search`   — هر کاربر با سشن. **بدون** بهای خرید/تمام‌شده.
//   • `/api/products/cost-search` — فقط ADMIN. بهای تمام‌شده و موجودی هم دارد.
// اگر این کامپوننت مسیر را هاردکد می‌کرد، یا هر دو مصرف‌کننده مجبور به مسیر ادمین
// می‌شدند (بی‌فایده برای صندوق) یا هر دو به مسیر عمومی می‌رفتند و آن‌وقت بهای خرید از
// مسیر صندوق برای اپراتور قابل دیدن می‌شد — همان نشتی که فرم تولید صریحاً از آن اجتناب
// کرده (`app/(protected)/production/components/production-form.tsx`).
'use client'

import { useEffect, useRef, useState } from 'react'
import { Input, ScrollArea } from '@atlas/ui'
import { apiFetch } from '@/lib/api-fetch'

export interface ProductSearchHit {
  id: string
  name: string
  sku?: string
  unit?: string | null
  unitCode?: string | null
  [key: string]: unknown
}

interface ProductSearchComboboxProps<T extends ProductSearchHit> {
  /** مسیر API جست‌وجو — همیشه `?q=` می‌گیرد و `{ success: true; data: T[] }` برمی‌گرداند */
  endpoint: string
  onSelect: (hit: T) => void
  placeholder?: string
  /** حداقل طول عبارت برای شروع جست‌وجو — پیش‌فرض ۲ */
  minChars?: number
  /** برای پاک‌کردن فیلد از بیرون (مثلاً بعد از تغییر هدف انتخاب) */
  resetKey?: string | number
}

export function ProductSearchCombobox<T extends ProductSearchHit>({
  endpoint,
  onSelect,
  placeholder,
  minChars = 2,
  resetKey,
}: ProductSearchComboboxProps<T>) {
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<T[]>([])
  const [isFetching, setIsFetching] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setQuery('')
    setHits([])
  }, [resetKey])

  useEffect(() => {
    const q = query.trim()
    if (q.length < minChars) {
      setHits([])
      setIsFetching(false)
      return
    }
    let cancelled = false
    setIsFetching(true)
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<{ success: true; data: T[] }>(
          `${endpoint}?q=${encodeURIComponent(q)}`,
        )
        if (!cancelled) setHits(res.data.slice(0, 20))
      } catch {
        if (!cancelled) setHits([])
      } finally {
        if (!cancelled) setIsFetching(false)
      }
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query, endpoint, minChars])

  function pick(hit: T) {
    onSelect(hit)
    setQuery('')
    setHits([])
    inputRef.current?.focus()
  }

  return (
    <div className="relative">
      <Input
        ref={inputRef}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder ?? 'جست‌وجوی کالا — نام، SKU یا بارکد'}
      />
      {(hits.length > 0 || isFetching) && query.trim().length >= minChars && (
        <div className="absolute z-20 mt-1 w-full rounded-md border border-border bg-popover shadow-md">
          <ScrollArea className="max-h-72">
            {isFetching && hits.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">در حال جست‌وجو...</div>
            ) : hits.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">کالایی یافت نشد</div>
            ) : (
              hits.map((hit) => (
                <button
                  key={hit.id}
                  type="button"
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm hover:bg-muted"
                  onClick={() => pick(hit)}
                >
                  <span className="truncate">{hit.name}</span>
                  {hit.sku && (
                    <span className="shrink-0 font-mono text-xs text-muted-foreground" dir="ltr">
                      {hit.sku}
                    </span>
                  )}
                </button>
              ))
            )}
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
