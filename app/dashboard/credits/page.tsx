import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { CreditsStats } from './_components/credits-stats'
import { CreditsFilters } from './_components/credits-filters'
import { CreditsTable } from './_components/credits-table'

export const metadata = { title: 'مدیریت اعتبارات | سامانه مدیریت اعتبارات' }

export default function CreditsPage() {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">مدیریت اعتبارات</h1>
          <p className="text-muted-foreground text-sm mt-1">تخصیص و پیگیری اعتبارات پرسنل</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/dashboard/credits/report">
            <Button variant="outline" size="sm" aria-label="گزارش">
              <KeenIcon icon="chart-pie-simple" className="me-2 text-sm" />
              گزارش
            </Button>
          </Link>
          <Link href="/dashboard/credits/new">
            <Button variant="primary" size="sm">
              <KeenIcon icon="plus" className="me-2 text-sm" />
              اعتبار جدید
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <Suspense fallback={
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      }>
        <CreditsStats />
      </Suspense>

      {/* Table */}
      <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
        <Suspense fallback={<Skeleton className="h-10 w-full mb-4" />}>
          <CreditsFilters />
        </Suspense>
        <Suspense fallback={
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        }>
          <CreditsTable />
        </Suspense>
      </div>
    </div>
  )
}
