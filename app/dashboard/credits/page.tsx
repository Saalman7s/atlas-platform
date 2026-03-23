import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { CreditsStats } from './_components/credits-stats'
import { CreditsFilters } from './_components/credits-filters'
import { CreditsTable } from './_components/credits-table'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'

export const metadata = { title: 'مدیریت اعتبارات | سامانه مدیریت اعتبارات' }

export default function CreditsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت اعتبارات</ToolbarTitle>
            <p className="text-sm text-muted-foreground">تخصیص و پیگیری اعتبارات پرسنل</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/credits/report">
              <Button variant="outline" size="sm">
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
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({length:4}).map((_,i)=><Skeleton key={i} className="h-24 rounded-xl"/>)}</div>}>
            <CreditsStats />
          </Suspense>
          <div className="bg-card rounded-xl border border-border p-5 shadow-sm">
            <Suspense fallback={<Skeleton className="h-10 w-full mb-4" />}><CreditsFilters /></Suspense>
            <Suspense fallback={<div className="space-y-3 mt-4">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full"/>)}</div>}>
              <CreditsTable />
            </Suspense>
          </div>
        </div>
      </Container>
    </>
  )
}
