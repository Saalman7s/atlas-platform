// Source: apps/mizban/app/dashboard/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { requireAuth } from '@/lib/current-user'
import { getActiveEvent } from '@/lib/services/event-service'
import { PersonsTable } from './_components/persons-table'

export const metadata = { title: 'میهمانان' }

export default async function GuestsPage() {
  const user = await requireAuth()

  const activeEvent = user.tenantId ? await getActiveEvent(user.tenantId) : null

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>میهمانان</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              {activeEvent ? `فهرست افراد دوره‌ی جاری: ${activeEvent.name}` : 'خوش آمدید به سامانه میزبان'}
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container className="flex flex-col gap-5">
        {!user.tenantId ? (
          <Alert variant="destructive">
            <AlertTitle>دسترسی به فهرست میهمانان</AlertTitle>
            <AlertDescription>فهرست میهمانان فقط برای کاربران یک مستأجر مشخص نمایش داده می‌شود.</AlertDescription>
          </Alert>
        ) : !activeEvent ? (
          <Alert variant="destructive">
            <AlertTitle>دوره‌ی فعالی وجود ندارد</AlertTitle>
            <AlertDescription>ابتدا از بخش «مدیریت دوره‌ها» یک دوره را فعال کنید.</AlertDescription>
          </Alert>
        ) : (
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <PersonsTable />
          </Suspense>
        )}
      </Container>
    </>
  )
}
