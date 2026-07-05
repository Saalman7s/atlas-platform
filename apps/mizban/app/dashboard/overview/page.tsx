// Source: apps/mizban/app/dashboard/events/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { requireAuth } from '@/lib/current-user'
import { getActiveEvent } from '@/lib/services/event-service'
import { getSettings } from '@/lib/services/settings-service'
import { DashboardStats } from './_components/dashboard-stats'
import { MealCountTable } from './_components/meal-count-table'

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
          </>
        )}
      </Container>
    </>
  )
}
