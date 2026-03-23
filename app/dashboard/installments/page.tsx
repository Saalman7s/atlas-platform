import { Suspense } from 'react'
import { InstallmentsStats } from './_components/installments-stats'
import { InstallmentsFilters } from './_components/installments-filters'
import { InstallmentsTable } from './_components/installments-table'
import { Skeleton } from '@/components/ui/skeleton'

export default function InstallmentsPage() {
  return (
    <div className="container-fluid py-6 px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">مدیریت اقساط</h1>
        <p className="text-muted-foreground text-sm mt-1">مشاهده و مدیریت وضعیت پرداخت اقساط</p>
      </div>

      <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">{Array.from({length:4}).map((_,i)=><div key={i} className="card h-28 animate-pulse bg-muted/30 rounded-xl"/>)}</div>}>
        <InstallmentsStats />
      </Suspense>

      <div className="card p-5">
        <Suspense fallback={<Skeleton className="h-10 w-full mb-5" />}>
          <InstallmentsFilters />
        </Suspense>
        <Suspense fallback={<div className="space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full"/>)}</div>}>
          <InstallmentsTable />
        </Suspense>
      </div>
    </div>
  )
}
