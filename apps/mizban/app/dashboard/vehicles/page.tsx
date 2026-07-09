// Source: apps/mizban/app/dashboard/guests/page.tsx
import { Suspense } from 'react'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { requireAuth } from '@/lib/current-user'
import { getActiveEvent } from '@/lib/services/event-service'
import { VehiclesTable } from './_components/vehicles-table'

export const metadata = { title: 'وسایل نقلیه' }

export default async function VehiclesPage() {
  const user = await requireAuth()
  const activeEvent = user.tenantId ? await getActiveEvent(user.tenantId) : null

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>وسایل نقلیه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              جست‌وجوی خودرو با پلاک برای پیدا کردن خودرو و صاحب آن
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="flex flex-col gap-5">
        {!user.tenantId ? (
          <Alert variant="destructive">
            <AlertTitle>دسترسی به وسایل نقلیه</AlertTitle>
            <AlertDescription>این بخش فقط برای کاربران یک مستأجر مشخص نمایش داده می‌شود.</AlertDescription>
          </Alert>
        ) : !activeEvent ? (
          <Alert variant="destructive">
            <AlertTitle>دوره‌ی فعالی وجود ندارد</AlertTitle>
            <AlertDescription>ابتدا از بخش «مدیریت دوره‌ها» یک دوره را فعال کنید.</AlertDescription>
          </Alert>
        ) : (
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <VehiclesTable />
          </Suspense>
        )}
      </Container>
    </>
  )
}
