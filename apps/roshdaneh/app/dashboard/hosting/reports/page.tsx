// Source: apps/mizban/app/dashboard/events/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireRole } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'
import { ReportsEventList } from './_components/reports-event-list'

export const metadata = { title: 'گزارش دوره‌ها' }

export default async function ReportsPage() {
  await requireRole([Role.ADMIN])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>گزارش دوره‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">گزارش نهایی هر دوره پس از اتمام، یا گزارش میان‌دوره برای دوره‌ی فعال</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <ReportsEventList />
        </Suspense>
      </Container>
    </>
  )
}
