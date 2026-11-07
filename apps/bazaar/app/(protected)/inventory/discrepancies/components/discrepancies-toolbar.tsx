// Source: apps/bazaar/app/(protected)/assets/components/assets-toolbar.tsx (همان الگو)
// فاز ۱۹ کارت ۱۵ — نوار ابزار صفحهٔ دفتر مغایرت انبار.
//
// 🔴 این صفحه دکمهٔ «ثبت جدید» ندارد و نباید داشته باشد: ردیف دفتر مغایرت فقط به دو
// شکل ساخته می‌شود — تأیید سند تولید با کسری (کارت ۰۲) و شمارش انبار (کارت ۰۶) —
// و هیچ مسیر POST ای برای ساخت دستی وجود ندارد (کارت ۰۵: «فقط خواندن»). پس تنها
// کنش این نوار، رفتن به صفحهٔ شمارش انبار است، که منبع دوم همین دفتر است.
'use client'

import Link from 'next/link'
import { Button, KeenIcon } from '@atlas/ui'

export function DiscrepanciesToolbar() {
  return (
    <div className="flex items-center flex-wrap gap-2.5 justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-foreground">دفتر مغایرت انبار</h1>
        <span className="text-sm text-muted-foreground">
          کسری تولید و اختلاف شمارش، در یک دفتر — هر ردیف باز تا ثبت نتیجه بسته شدن
          دوره را متوقف می‌کند
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="outline" asChild>
          <Link href="/inventory">
            <KeenIcon icon="archive" className="size-4" />
            انبار و شمارش
          </Link>
        </Button>
      </div>
    </div>
  )
}
