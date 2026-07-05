// Source: apps/etebar/app/dashboard/contracts/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { requireRole } from '@/lib/current-user'
import { db, Role } from '@/lib/db'
import { NewEventButton } from './_components/new-event-button'
import { EventsTable } from './_components/events-table'

export const metadata = { title: 'مدیریت دوره‌ها | میزبان' }

export default async function EventsPage() {
  const user = await requireRole([Role.ADMIN])
  if (!user.tenantId) throw new Error('FORBIDDEN: کاربر ADMIN بدون مستأجر معتبر')
  const settings = await db.tenantSettings.findUnique({ where: { tenantId: user.tenantId } })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت دوره‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">در هر لحظه فقط یک دوره می‌تواند فعال باشد</p>
          </ToolbarHeading>
          <ToolbarActions>
            <NewEventButton
              defaultCardStart={settings?.defaultCardStart}
              defaultCardCount={settings?.defaultCardCount}
              defaultMeals={
                settings
                  ? {
                      breakfastStart: settings.defaultBreakfastStart,
                      breakfastEnd: settings.defaultBreakfastEnd,
                      lunchStart: settings.defaultLunchStart,
                      lunchEnd: settings.defaultLunchEnd,
                      dinnerStart: settings.defaultDinnerStart,
                      dinnerEnd: settings.defaultDinnerEnd,
                    }
                  : undefined
              }
            />
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <EventsTable />
        </Suspense>
      </Container>
    </>
  )
}
