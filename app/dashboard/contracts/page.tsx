import { Suspense } from 'react'
import Link from 'next/link'
import { ContractsStats } from './_components/contracts-stats'
import { ContractsTable } from './_components/contracts-table'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'

export const metadata = { title: 'مدیریت قراردادها | سامانه مدیریت اعتبارات' }

export default function ContractsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت قراردادها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">لیست قراردادهای سازمان</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/contracts/report">
              <Button variant="outline" size="sm">
                <KeenIcon icon="chart-pie-simple" className="me-2 text-sm" />
                گزارش
              </Button>
            </Link>
            <Link href="/dashboard/contracts/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2" />
                قرارداد جدید
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-4 gap-5">{Array.from({length:4}).map((_,i)=><div key={i} className="h-28 animate-pulse bg-muted/30 rounded-xl"/>)}</div>}>
            <ContractsStats />
          </Suspense>
          <Suspense fallback={<div className="space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full"/>)}</div>}>
            <ContractsTable />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
