// Source: apps/mizban/app/dashboard/vehicles/page.tsx
import { Suspense } from 'react'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { requireRole } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { KhademStats } from './_components/khadem-stats'
import { KhademsTable } from './_components/khadems-table'

export const metadata = { title: 'خادمان' }

export default async function KhademsPage() {
  const user = await requireRole([Role.ADMIN])
  const activeEvent = user.tenantId ? await getActiveEvent(user.tenantId) : null

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>خادمان</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت خادمان، بخش‌ها و کارت تردد آن‌ها برای دوره‌ی جاری</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="flex flex-col gap-5">
        {!activeEvent ? (
          <Alert variant="destructive">
            <AlertTitle>دوره‌ی فعالی وجود ندارد</AlertTitle>
            <AlertDescription>ابتدا از بخش «مدیریت دوره‌ها» یک دوره را فعال کنید.</AlertDescription>
          </Alert>
        ) : (
          <Suspense fallback={<Skeleton className="h-24 w-full" />}>
            <KhademStats />
          </Suspense>
        )}
        {activeEvent && (
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <KhademsTable />
          </Suspense>
        )}
      </Container>
    </>
  )
}
