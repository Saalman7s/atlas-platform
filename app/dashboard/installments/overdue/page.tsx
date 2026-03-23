import { Suspense } from 'react'
import { InstallmentsFilters } from '../_components/installments-filters'
import { InstallmentsTable } from '../_components/installments-table'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'

export default function OverdueInstallmentsPage() {
  return (
    <div className="container-fluid py-6 px-6">
      <div className="mb-6 flex items-center gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-foreground">اقساط معوق</h1>
            <Badge variant="destructive">معوق</Badge>
          </div>
          <p className="text-muted-foreground text-sm mt-1">اقساطی که از سررسید آنها گذشته و هنوز پرداخت نشده‌اند</p>
        </div>
      </div>

      <div className="card p-5">
        <Suspense fallback={<Skeleton className="h-10 w-full mb-5" />}>
          <InstallmentsFilters hideStatus />
        </Suspense>
        <Suspense fallback={<div className="space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full"/>)}</div>}>
          <InstallmentsTable overdueOnly />
        </Suspense>
      </div>
    </div>
  )
}
