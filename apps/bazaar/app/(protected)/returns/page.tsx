// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/order-details/page.tsx
'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { ReturnList } from './components/return-list'
import { ReturnForm } from './components/return-form'
import { CancelInvoiceDialog } from './components/cancel-invoice-dialog'

type View = 'list' | 'new'

export default function ReturnsPage() {
  const [view, setView] = useState<View>('list')
  const [cancelOpen, setCancelOpen] = useState(false)

  // ۱۴۰۵/۰۶/۱۴: این صفحه از منوی اپراتور هم قابل‌دسترس شد (مرجوعی برایش باز شد)، ولی
  // «ابطال فاکتور» جدا مانده و هنوز فقط‌مدیر است (DELETE /api/invoices/[id] با requireAdmin).
  // مخفی‌کردن دکمه این‌جا فقط تزئین است؛ مرز واقعی سمت سرور همان‌جاست.
  const { data: session } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role ?? ''
  const canCancelInvoice = role === 'ADMIN' || role === 'SUPER_ADMIN'

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">مرجوعی و ابطال</h1>
          <span className="text-sm text-muted-foreground">
            {view === 'list' ? 'فهرست مرجوعی‌های ثبت‌شده' : 'ثبت مرجوعی جدید'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {view === 'list' ? (
            <>
              {canCancelInvoice && (
                <Button variant="outline" onClick={() => setCancelOpen(true)}>
                  <KeenIcon icon="cross-circle" className="size-4" />
                  ابطال فاکتور
                </Button>
              )}
              <Button variant="mono" onClick={() => setView('new')}>
                <KeenIcon icon="arrow-circle-left" className="size-4" />
                مرجوعی جدید
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setView('list')}>
              <KeenIcon icon="arrow-right" className="size-4" />
              بازگشت به فهرست
            </Button>
          )}
        </div>
      </div>

      {view === 'list' ? <ReturnList /> : <ReturnForm onSuccess={() => setView('list')} />}

      <CancelInvoiceDialog open={cancelOpen} onOpenChange={setCancelOpen} />
    </Container>
  )
}
