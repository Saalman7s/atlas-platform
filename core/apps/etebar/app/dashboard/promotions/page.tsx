import { Suspense } from 'react'
import Link from 'next/link'
import { PromotionsStats } from './_components/promotions-stats'
import { PromotionsTable } from './_components/promotions-table'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'

export const metadata = { title: 'مدیریت تبلیغات | اعتبار' }

export default function PromotionsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت تبلیغات</ToolbarTitle>
            <p className="text-sm text-muted-foreground">لیست کمپین‌ها و تبلیغات سازمان</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/promotions/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2" />
                تبلیغ جدید
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-4 gap-5">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-28 animate-pulse bg-muted/30 rounded-xl" />)}</div>}>
            <PromotionsStats />
          </Suspense>
          <div className="bg-card rounded-xl border border-border shadow-sm">
            <Suspense fallback={<div className="p-5 space-y-3"><Skeleton className="h-10 w-full mb-5" />{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>}>
              <PromotionsTable />
            </Suspense>
          </div>
        </div>
      </Container>
    </>
  )
}
