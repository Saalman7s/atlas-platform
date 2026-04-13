// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx
import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { Card } from '@/components/ui/card'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { CreditsStats } from './_components/credits-stats'
import { CreditsTable } from './_components/credits-table'

export const metadata = { title: 'مدیریت اعتبارات | سامانه مدیریت اعتبارات' }

export default function CreditsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت اعتبارات</ToolbarTitle>
            <p className="text-sm text-muted-foreground">تخصیص و پیگیری درخواست‌های اعتبار پرسنل</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/credits/report">
              <Button variant="outline" size="sm">
                <KeenIcon icon="chart-pie-simple" className="me-2 size-4" />
                گزارش
              </Button>
            </Link>
            <Link href="/dashboard/credits/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2 size-4" />
                اعتبار جدید
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-5">
          <Suspense
            fallback={
              <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Card key={i} className="h-28 animate-pulse bg-muted/30" />
                ))}
              </div>
            }
          >
            <CreditsStats />
          </Suspense>
          <Suspense
            fallback={
              <Card className="space-y-3 p-5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </Card>
            }
          >
            <CreditsTable />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
