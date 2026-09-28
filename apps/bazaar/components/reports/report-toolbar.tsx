// فاز ۲۴ گام ۳ / کارت ۲۸ — نوار ابزار عمومی گزارش (ت۴۶، ت۴۷).
// 🔴 لینک اکسل یک <a href> است، نه import — ت۴۷.
//    فرمت URL: /api/accounting/reports/<key>/export?format=xlsx&<params>
// 🔴 این فایل نباید هیچ نام گزارشی یا مفهوم حسابداری‌ای داشته باشد.
'use client'

import * as React from 'react'
import { ReportPrintButton } from '@atlas/export'
import { KeenIcon } from '@atlas/ui'

export interface ReportToolbarProps {
  /** عنوان تعریف برای نمایش. */
  title: string
  /** کلید گزارش — برای ساختن URL اکسل. */
  definitionKey: string
  /** پارامترهای فعلی — همان پارامترها در query string لینک اکسل می‌روند. */
  params: Record<string, unknown>
}

/** پارامترهای عمومی (Record) را به query string تبدیل می‌کند.
 *  آرایه‌ها با کاما جدا می‌شوند — reportParamsFromSearchParams در shared.ts آن را برعکس می‌کند. */
function buildQueryString(params: Record<string, unknown>): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue
    if (Array.isArray(value)) {
      sp.set(key, value.join(','))
    } else {
      sp.set(key, String(value))
    }
  }
  const qs = sp.toString()
  return qs ? `&${qs}` : ''
}

export function ReportToolbar({ title, definitionKey, params }: ReportToolbarProps) {
  const excelHref = `/api/accounting/reports/${definitionKey}/export?format=xlsx${buildQueryString(params)}`

  return (
    <div
      className="flex items-center justify-between gap-4 px-4 py-3 border-b border-border"
      dir="rtl"
    >
      <h1 className="text-base font-semibold text-foreground">{title}</h1>

      <div className="flex items-center gap-2 shrink-0">
        {/* ت۴۷: لینک اکسل — href ساده، هرگز import از endpoint */}
        <a
          href={excelHref}
          className="inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium border border-border bg-background hover:bg-muted transition-colors text-foreground"
          download
        >
          <KeenIcon icon="file-down" className="text-sm" />
          اکسل
        </a>

        {/* دکمه چاپ */}
        <ReportPrintButton className="inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium border border-border bg-background hover:bg-muted transition-colors text-foreground" />
      </div>
    </div>
  )
}
