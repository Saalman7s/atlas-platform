import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { PersonnelFilters } from './_components/personnel-filters'
import { PersonnelTable } from './_components/personnel-table'

export const metadata = { title: 'لیست پرسنل | سامانه مدیریت اعتبارات' }

export default function PersonnelPage() {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">مدیریت پرسنل</h1>
          <p className="text-muted-foreground text-sm mt-1">لیست و مدیریت پرسنل سازمان</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" aria-label="خروجی اکسل">
            <KeenIcon icon="file-down" className="me-2 text-sm" />
            خروجی اکسل
          </Button>
          <Link href="/dashboard/personnel/create">
            <Button variant="primary" size="sm">
              <KeenIcon icon="plus" className="me-2 text-sm" />
              افزودن پرسنل
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters + Table */}
      <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
        <Suspense fallback={<Skeleton className="h-10 w-full mb-4" />}>
          <PersonnelFilters />
        </Suspense>
        <Suspense fallback={
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        }>
          <PersonnelTable />
        </Suspense>
      </div>
    </div>
  )
}
