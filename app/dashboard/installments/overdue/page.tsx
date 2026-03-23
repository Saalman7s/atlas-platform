import { Suspense } from 'react'
import { InstallmentsFilters } from '../_components/installments-filters'
import { InstallmentsTable } from '../_components/installments-table'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'

export const metadata = { title: 'اقساط معوق | اعتبار' }

export default function OverdueInstallmentsPage() {
  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle><span className="flex items-center gap-2">اقساط معوق <Badge variant="destructive">معوق</Badge></span></ToolbarTitle>
          <p className="text-sm text-muted-foreground">اقساطی که از سررسید آنها گذشته و هنوز پرداخت نشده‌اند</p>
        </ToolbarHeading>
      </Toolbar>
      <div className="card p-5">
        <Suspense fallback={<Skeleton className="h-10 w-full mb-5" />}>
          <InstallmentsFilters hideStatus />
        </Suspense>
        <Suspense fallback={<div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>}>
          <InstallmentsTable overdueOnly />
        </Suspense>
      </div>
    </Container>
  )
}
