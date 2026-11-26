// sms/page.tsx — ETB-M28 کارت ۰۷
// کپی از apps/etebar/app/dashboard/promotions/page.tsx؛
// تفاوت: عنوان «پیامک انبوه»، لینک «کمپین جدید» به /dashboard/sms/new

import { Suspense } from 'react'
import Link from 'next/link'
import { SmsCampaignsTable } from './_components/sms-campaigns-table'
import { Button, KeenIcon, Skeleton, Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'

export const metadata = { title: 'پیامک انبوه | اعتبار' }

export default function SmsCampaignsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>پیامک انبوه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت کمپین‌های پیامکی سازمان</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/sms/new">
              <Button
                variant="primary"
                size="sm"
                data-testid="sms-campaign-new"
              >
                <KeenIcon icon="plus" className="me-2" />
                کمپین جدید
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Suspense
          fallback={
            <div className="p-5 space-y-3">
              <Skeleton className="h-10 w-full mb-5" />
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          }
        >
          <div data-testid="sms-campaigns-page">
            <SmsCampaignsTable />
          </div>
        </Suspense>
      </Container>
    </>
  )
}
