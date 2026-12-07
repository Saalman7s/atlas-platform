// Source: apps/mizban/app/dashboard/events/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { requireAuth } from '@/lib/hosting/current-user'
import { getActiveEvent } from '@/lib/hosting/services/event-service'
import { getSettings } from '@/lib/hosting/services/settings-service'
import { DashboardStats } from './_components/dashboard-stats'
import { MealCountTable } from './_components/meal-count-table'
import { PlannedAttendanceTable } from './_components/planned-attendance-table'

export default async function DashboardPage() {
  const user = await requireAuth()

  const activeEvent = user.tenantId ? await getActiveEvent(user.tenantId) : null
  const settings = user.tenantId ? await getSettings(user.tenantId) : null

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>داشبورد</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              {activeEvent ? `آمار دوره‌ی جاری: ${activeEvent.name}` : 'خوش آمدید به سامانه میزبان'}
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="flex flex-col gap-5">
        {!user.tenantId ? (
          <Alert variant="destructive">
            <AlertTitle>دسترسی به آمار مستأجر</AlertTitle>
            <AlertDescription>آمار دوره فقط برای کاربران یک مستأجر مشخص نمایش داده می‌شود.</AlertDescription>
          </Alert>
        ) : !activeEvent ? (
          <Alert variant="destructive">
            <AlertTitle>دوره‌ی فعالی وجود ندارد</AlertTitle>
            <AlertDescription>ابتدا از بخش «مدیریت دوره‌ها» یک دوره را فعال کنید.</AlertDescription>
          </Alert>
        ) : (
          <>
            <Suspense fallback={<Skeleton className="h-28 w-full" />}>
              <DashboardStats enableDeposits={settings?.enableDeposits ?? false} />
            </Suspense>
            <Suspense fallback={<Skeleton className="h-48 w-full" />}>
              <MealCountTable />
            </Suspense>
            <Suspense fallback={<Skeleton className="h-48 w-full" />}>
              <PlannedAttendanceTable />
            </Suspense>
          </>
        )}
      </Container>
    </>
  )
}
