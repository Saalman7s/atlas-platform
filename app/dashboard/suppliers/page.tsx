import { Suspense } from 'react'
import Link from 'next/link'
import { SuppliersFilters } from './_components/suppliers-filters'
import { SuppliersTable } from './_components/suppliers-table'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'

export default function SuppliersPage() {
  return (
    <div className="container-fluid py-6 px-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">مدیریت فروشگاه‌ها</h1>
          <p className="text-muted-foreground text-sm mt-1">لیست فروشگاه‌های طرف قرارداد</p>
        </div>
        <Link href="/dashboard/suppliers/new">
          <Button variant="primary">
            <KeenIcon icon="plus" className="me-2" />
            افزودن فروشگاه
          </Button>
        </Link>
      </div>

      <div className="card p-5">
        <Suspense fallback={<Skeleton className="h-10 w-full mb-5" />}>
          <SuppliersFilters />
        </Suspense>
        <Suspense fallback={<div className="space-y-3">{Array.from({length:8}).map((_,i)=><Skeleton key={i} className="h-12 w-full"/>)}</div>}>
          <SuppliersTable />
        </Suspense>
      </div>
    </div>
  )
}
