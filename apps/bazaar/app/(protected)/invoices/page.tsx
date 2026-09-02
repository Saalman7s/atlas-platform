// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/order-list/page.tsx
'use client'

import Link from 'next/link'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { InvoiceList } from './components/invoice-list'

export default function InvoicesPage() {
  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">فاکتورها</h1>
          <span className="text-sm text-muted-foreground">
            فاکتورها و پیش‌فاکتورهای ثبت‌شده — چاپ دوبارهٔ فیش و تأیید پیش‌فاکتور
          </span>
        </div>
        <Button variant="primary" asChild>
          <Link href="/pos">
            <KeenIcon icon="shop" className="size-4" />
            فروش جدید
          </Link>
        </Button>
      </div>

      <InvoiceList />
    </Container>
  )
}
