// Source: apps/mizban/app/dashboard/reception/page.tsx
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { requireRole } from '@/lib/current-user'
import { Role } from '@/lib/db'
import { getActiveEvent } from '@/lib/services/event-service'
import { getSettings } from '@/lib/services/settings-service'
import { DepositsTable } from './_components/deposits-table'
import { NewDepositButton } from './_components/new-deposit-button'

export const metadata = { title: 'امانات | میزبان' }

export default async function DepositsPage() {
  const user = await requireRole([Role.ADMIN, Role.DEPOSIT])
  if (!user.tenantId) throw new Error('FORBIDDEN: کاربر بدون مستأجر معتبر')
  const [activeEvent, settings] = await Promise.all([getActiveEvent(user.tenantId), getSettings(user.tenantId)])
  const ready = settings.enableDeposits && !!activeEvent

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>امانات</ToolbarTitle>
            <p className="text-sm text-muted-foreground">ثبت قبض امانت برای سپارنده و اقلام سپرده‌شده</p>
          </ToolbarHeading>
          {ready && (
            <ToolbarActions>
              <NewDepositButton />
            </ToolbarActions>
          )}
        </Toolbar>
      </Container>
      <Container>
        {!settings.enableDeposits ? (
          <Alert variant="destructive">
            <AlertTitle>ماژول امانات غیرفعال است</AlertTitle>
            <AlertDescription>برای استفاده از این بخش، ابتدا از تنظیمات، «امانات» را فعال کنید.</AlertDescription>
          </Alert>
        ) : !activeEvent ? (
          <Alert variant="destructive">
            <AlertTitle>دوره‌ی فعالی وجود ندارد</AlertTitle>
            <AlertDescription>ابتدا از بخش «مدیریت دوره‌ها» یک دوره را فعال کنید.</AlertDescription>
          </Alert>
        ) : (
          <DepositsTable />
        )}
      </Container>
    </>
  )
}
