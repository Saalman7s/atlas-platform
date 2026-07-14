import { Suspense } from 'react'
import Link from 'next/link'
import { SuppliersFilters } from './_components/suppliers-filters'
import { SupplierCards } from './_components/supplier-cards'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'

export default function SuppliersPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت تأمین‌کنندگان</ToolbarTitle>
            <p className="text-sm text-muted-foreground">لیست فروشگاه‌های طرف قرارداد</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/suppliers/import">
              <Button variant="secondary" size="sm">
                <KeenIcon icon="file-up" className="me-2" />
                ورود دسته‌ای فاکتور
              </Button>
            </Link>
            <Link href="/dashboard/suppliers/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2" />
                افزودن تأمین‌کننده
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
            <Suspense fallback={<Skeleton className="h-10 w-full" />}><SuppliersFilters /></Suspense>
          </div>
          <Suspense fallback={<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-52 rounded-xl"/>)}</div>}>
            <SupplierCards />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
