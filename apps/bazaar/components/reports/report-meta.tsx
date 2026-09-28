// فاز ۲۴ گام ۳ / کارت ۲۸ — بلوک متادیتا (ت۳۱، ت۳۹، ت۴۶).
// 🔴 این فایل نباید هیچ نام فیلد meta یا مفهوم حسابداری‌ای داشته باشد.
//    فهرست ردیف‌های نمایشی از buildMetaDisplayItems در use-report.ts می‌آید.
'use client'

import * as React from 'react'
import type { MetaDisplayItem } from '@/hooks/use-report'

export interface ReportMetaProps {
  items: MetaDisplayItem[]
}

export function ReportMeta({ items }: ReportMetaProps) {
  if (items.length === 0) return null

  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 border-b border-border bg-muted/20 text-xs"
      dir="rtl"
    >
      {items.map(({ label, value }) => (
        <span key={label} className="flex items-center gap-1 text-xs text-muted-foreground whitespace-nowrap">
          <span className="font-medium text-foreground/70">{label}:</span>
          <span>{value}</span>
        </span>
      ))}
    </div>
  )
}
