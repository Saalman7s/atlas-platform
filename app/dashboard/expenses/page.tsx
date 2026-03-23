import { Suspense } from 'react'
import Link from 'next/link'
import { ExpensesStats } from './_components/expenses-stats'
import { ExpensesTable } from './_components/expenses-table'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata = { title: 'مدیریت هزینه‌ها | سامانه مدیریت اعتبارات' }

export default function ExpensesPage() {
  return (
    <div className="container-fluid py-6 px-6">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">مدیریت هزینه‌ها</h1>
          <p className="text-muted-foreground text-sm mt-1">ثبت و پیگیری هزینه‌های سازمان</p>
        </div>
        <Link href="/dashboard/expenses/new">
          <Button variant="primary">
            <KeenIcon icon="plus" className="me-2" />
            هزینه جدید
          </Button>
        </Link>
      </div>

      <Suspense fallback={
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-28 animate-pulse bg-muted/30 rounded-xl" />)}
        </div>
      }>
        <ExpensesStats />
      </Suspense>

      <div className="card p-5">
        <Suspense fallback={
          <div className="space-y-3">
            <Skeleton className="h-10 w-full mb-5" />
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        }>
          <ExpensesTable />
        </Suspense>
      </div>
    </div>
  )
}
