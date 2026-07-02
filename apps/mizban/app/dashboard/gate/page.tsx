// Source: apps/mizban/app/dashboard/reception/page.tsx
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { requireRole } from '@/lib/current-user'
import { Role } from '@/lib/db'
import { getActiveEvent } from '@/lib/services/event-service'
import { GatePanel } from './_components/gate-panel'

export const metadata = { title: 'تردد | میزبان' }

export default async function GatePage() {
  const user = await requireRole([Role.ADMIN, Role.GATE])
  if (!user.tenantId) throw new Error('FORBIDDEN: کاربر بدون مستأجر معتبر')
  const activeEvent = await getActiveEvent(user.tenantId)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تردد</ToolbarTitle>
            <p className="text-sm text-muted-foreground">تایپ یا اسکن شماره کارت تردد برای ثبت ورود</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        {activeEvent ? (
          <GatePanel eventName={activeEvent.name} />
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
