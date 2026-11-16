// Source: apps/bazaar/app/(protected)/inventory/discrepancies/components/discrepancies-toolbar.tsx
// فاز ۲۷ کارت ۲۴ — نوار ابزار صفحهٔ «پارتی و انقضا».
//
// 🔴 این صفحه دکمهٔ «ثبت پارتی جدید» ندارد و نباید داشته باشد: پارتی فقط از مسیر
// سند ساخته می‌شود — خرید، تولید، مرجوعی، یا لحظهٔ روشن‌شدن ردیابی (Q34). یک دکمهٔ
// «افزودن» این‌جا یعنی موجودی‌ای که هیچ سندی پشتش نیست.
'use client'

import Link from 'next/link'
import { Button, KeenIcon } from '@atlas/ui'

export function BatchesToolbar() {
  return (
    <div className="flex items-center flex-wrap gap-2.5 justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-foreground">پارتی و انقضا</h1>
        <span className="text-sm text-muted-foreground">
          پارتی‌هایی که مهلت‌شان رو به پایان است — برای دیدن همهٔ پارتی‌های یک کالا،
          روی ردیفش بزنید
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="outline" asChild>
          <Link href="/inventory/incomplete-serials">
            <KeenIcon icon="barcode" className="size-4" />
            سریال‌های ناتمام
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/products">
            <KeenIcon icon="category" className="size-4" />
            کالاها
          </Link>
        </Button>
      </div>
    </div>
  )
}
