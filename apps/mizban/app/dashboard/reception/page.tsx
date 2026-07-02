// Source: apps/mizban/app/dashboard/events/page.tsx
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { requireRole } from '@/lib/current-user'
import { Role } from '@/lib/db'
import { getActiveEvent } from '@/lib/services/event-service'
import { ReceptionPanel } from './_components/reception-panel'

export const metadata = { title: 'پذیرش | میزبان' }

export default async function ReceptionPage() {
  const user = await requireRole([Role.ADMIN, Role.RECEPTION])
  if (!user.tenantId) throw new Error('FORBIDDEN: کاربر بدون مستأجر معتبر')
  const activeEvent = await getActiveEvent(user.tenantId)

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
          <ReceptionPanel eventName={activeEvent.name} />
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
