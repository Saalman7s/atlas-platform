// Source: apps/mizban/app/dashboard/page.tsx
import { Suspense } from 'react'
import Link from 'next/link'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { requireAuth } from '@/bonyad/lib/hosting/current-user'
import { getActiveEvent, getEventOrThrow } from '@/bonyad/lib/hosting/services/event-service'
import { getTenantOrThrow } from '@/bonyad/lib/hosting/services/tenant-service'
import { PersonsTable } from './_components/persons-table'

export const metadata = { title: 'میهمانان' }

interface PageProps {
  searchParams: Promise<{ eventId?: string; presenceStatus?: string }>
}

export default async function GuestsPage({ searchParams }: PageProps) {
  const user = await requireAuth()
  const { eventId: eventIdParam, presenceStatus: presenceStatusParam } = await searchParams

  const showAllEvents = eventIdParam === 'all'
  const specificEvent =
    user.tenantId && eventIdParam && !showAllEvents ? await getEventOrThrow(user.tenantId, eventIdParam).catch(() => null) : null

  const [activeEvent, tenant] = await Promise.all([
    user.tenantId && !eventIdParam ? getActiveEvent(user.tenantId) : null,
    user.tenantId ? getTenantOrThrow(user.tenantId) : null,
  ])

  const targetEvent = showAllEvents ? null : specificEvent ?? activeEvent
  // برای eventId مشخص/all همیشه جدول را نشان بده؛ فقط حالت پیش‌فرض (بدون پارامتر) به دوره‌ی فعال نیاز دارد
  const canShowTable = showAllEvents || (eventIdParam ? !!specificEvent : !!activeEvent)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>میهمانان</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              {showAllEvents
                ? 'فهرست افراد همه‌ی دوره‌ها'
                : targetEvent
                  ? `فهرست افراد دوره‌ی: ${targetEvent.name}`
                  : 'خوش آمدید به سامانه میزبان'}
            </p>
          </ToolbarHeading>
          {user.tenantId && !eventIdParam && (
            <ToolbarActions>
              <Button variant="outline" size="sm" asChild>
                <Link href="/dashboard/hosting/reception">
                  <KeenIcon icon="user-tick" className="me-1" />
                  پذیرش
                </Link>
              </Button>
              {tenant && (
                <Button variant="primary" size="sm" asChild>
                  <Link href={`/hosting/register/${tenant.slug}`} target="_blank" rel="noopener noreferrer">
                    <KeenIcon icon="exit-up" className="me-1" />
                    لینک ثبت‌نام
                  </Link>
                </Button>
              )}
            </ToolbarActions>
          )}
        </Toolbar>
      </Container>
      <Container className="flex flex-col gap-5">
        {!user.tenantId ? (
          <Alert variant="destructive">
            <AlertTitle>دسترسی به فهرست میهمانان</AlertTitle>
            <AlertDescription>فهرست میهمانان فقط برای کاربران یک مستأجر مشخص نمایش داده می‌شود.</AlertDescription>
          </Alert>
        ) : !canShowTable ? (
          <EmptyState
            illustration="2"
            title="دوره‌ی فعالی وجود ندارد"
            description="برای مشاهده‌ی فهرست میهمانان، ابتدا از بخش «مدیریت دوره‌ها» یک دوره را فعال کنید."
            actionLabel="مدیریت دوره‌ها"
            actionHref="/dashboard/hosting/events"
          />
        ) : (
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <PersonsTable eventId={showAllEvents ? 'all' : targetEvent?.id} initialPresenceFilter={presenceStatusParam} />
          </Suspense>
        )}
      </Container>
    </>
  )
}
