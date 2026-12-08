// Source: apps/mizban/app/dashboard/events/page.tsx
import { Suspense } from 'react'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { requireModule } from '@/bonyad/lib/hosting/current-user'
import { Module } from '@/bonyad/lib/hosting/db'
import { getActiveEvent } from '@/bonyad/lib/hosting/services/event-service'
import { getSettings } from '@/bonyad/lib/hosting/services/settings-service'
import { ReceptionPanel } from './_components/reception-panel'

export const metadata = { title: 'پذیرش' }

export default async function ReceptionPage() {
  const user = await requireModule(Module.RECEPTION)
  if (!user.tenantId) throw new Error('FORBIDDEN: کاربر بدون مستأجر معتبر')
  const [activeEvent, settings] = await Promise.all([getActiveEvent(user.tenantId), getSettings(user.tenantId)])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>پذیرش</ToolbarTitle>
            <p className="text-sm text-muted-foreground">اسکن یا تایپ کد ملی سرپرست برای ثبت گروه جدید یا نمایش رکورد موجود</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        {activeEvent ? (
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <ReceptionPanel
              enableCameraScan={settings.enableCameraScan}
              eventStartDate={activeEvent.startDate.toISOString().slice(0, 10)}
              eventEndDate={activeEvent.endDate.toISOString().slice(0, 10)}
              eventStartSlot={activeEvent.startSlot}
              eventEndSlot={activeEvent.endSlot}
            />
          </Suspense>
        ) : (
          <Alert variant="destructive">
            <AlertTitle>دوره‌ی فعالی وجود ندارد</AlertTitle>
            <AlertDescription>ابتدا از بخش «مدیریت دوره‌ها» یک دوره را فعال کنید.</AlertDescription>
          </Alert>
        )}
      </Container>
    </>
  )
}
