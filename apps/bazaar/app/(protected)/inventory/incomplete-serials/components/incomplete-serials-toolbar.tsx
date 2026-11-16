// Source: apps/bazaar/app/(protected)/inventory/discrepancies/components/discrepancies-toolbar.tsx
// فاز ۲۷ کارت ۲۴ (Q36=الف) — نوار ابزار «سریال‌های ناتمام».
'use client'

import Link from 'next/link'
import { Button, KeenIcon } from '@atlas/ui'

export function IncompleteSerialsToolbar() {
  return (
    <div className="flex items-center flex-wrap gap-2.5 justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-foreground">سریال‌های ناتمام</h1>
        <span className="text-sm text-muted-foreground">
          فروش‌هایی که در لحظهٔ صدور فاکتور شمارهٔ سریال‌شان در دسترس نبود — سریال
          واقعی را این‌جا ثبت کنید. خودِ فاکتور تغییر نمی‌کند.
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="outline" asChild>
          <Link href="/batches">
            <KeenIcon icon="calendar-tick" className="size-4" />
            پارتی و انقضا
          </Link>
        </Button>
      </div>
    </div>
  )
}
