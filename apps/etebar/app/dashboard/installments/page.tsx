import { Suspense } from 'react'
import { InstallmentsStats } from './_components/installments-stats'
import { InstallmentsFilters } from './_components/installments-filters'
import { InstallmentsTable } from './_components/installments-table'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'

import { Button } from '@/components/ui/button'
import { ToolbarActions } from '@/components/common/toolbar'
export default function InstallmentsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت اقساط</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مشاهده و مدیریت وضعیت پرداخت اقساط</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" onClick={() => window.open(`/api/installments/export?month=${new Date().toISOString().slice(0, 7)}`, '_blank')}>
              <span className="me-2">📊</span>خروجی اکسل ماه جاری
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-4 gap-5">{Array.from({length:4}).map((_,i)=><div key={i} className="h-28 animate-pulse bg-muted/30 rounded-xl"/>)}</div>}>
            <InstallmentsStats />
          </Suspense>
          <Suspense fallback={<div className="space-y-3 mt-4">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full"/>)}</div>}>
            <InstallmentsTable />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
