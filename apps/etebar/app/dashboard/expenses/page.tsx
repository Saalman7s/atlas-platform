import { Suspense } from 'react'
import Link from 'next/link'
import { ExpensesStats } from './_components/expenses-stats'
import { ExpensesTable } from './_components/expenses-table'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'

export const metadata = { title: 'مدیریت هزینه‌ها | سامانه مدیریت اعتبارات' }

export default function ExpensesPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت هزینه‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">ثبت و پیگیری هزینه‌های سازمان</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/expenses/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2" />
                هزینه جدید
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-4 gap-5">{Array.from({length:4}).map((_,i)=><div key={i} className="h-28 animate-pulse bg-muted/30 rounded-xl"/>)}</div>}>
            <ExpensesStats />
          </Suspense>
            <Suspense fallback={<div className="space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full"/>)}</div>}>
              <ExpensesTable />
            </Suspense>
        </div>
      </Container>
    </>
  )
}
