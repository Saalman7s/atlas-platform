// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx
import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { Card } from '@/components/ui/card'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { PurchaseRequestsStats } from './_components/purchase-requests-stats'
import { PurchaseRequestsTable } from './_components/purchase-requests-table'

export const metadata = { title: 'درخواست‌های خرید اعتباری | سامانه مدیریت اعتبارات' }

export default function PurchaseRequestsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>درخواست‌های خرید اعتباری</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              مدیریت درخواست‌های خرید اقساطی پرسنل از فروشگاه‌های طرف قرارداد
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/purchase-requests/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2 size-4" />
                درخواست جدید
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
            <PurchaseRequestsStats />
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
            <PurchaseRequestsTable />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
