import { Suspense } from 'react'
import { InstallmentsStats } from './_components/installments-stats'
import { InstallmentsTable } from './_components/installments-table'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'

export default function InstallmentsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت اقساط</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مشاهده و مدیریت وضعیت پرداخت اقساط</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-4 gap-5">{Array.from({length:4}).map((_,i)=><div key={i} className="h-28 animate-pulse bg-muted/30 rounded-xl"/>)}</div>}>
            <InstallmentsStats />
          </Suspense>
          <InstallmentsTable />
        </div>
      </Container>
    </>
  )
}
