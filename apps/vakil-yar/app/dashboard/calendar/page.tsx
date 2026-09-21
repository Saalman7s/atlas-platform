import { PageShell } from '@atlas/ui'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import { requireAuth, requireTenantPage } from '@/lib/current-user'
import { listCalendarEventsForUser } from '@/lib/calendar/calendar-service'
import { CalendarPanel } from './components/calendar-panel'

export const metadata = { title: 'تقویم وکیل' }

export default async function CalendarPage() {
  await requireAuth()
  const { user, tenantId } = await requireTenantPage()

  const jalaliYear = getJalaliYear()
  const jalaliMonth = getJalaliMonth()
  const events = await listCalendarEventsForUser(user, tenantId, jalaliYear, jalaliMonth)

  return (
    <PageShell
      title="تقویم وکیل"
      description="جلسات دادگاه، مهلت‌های پرونده و اقدامات مهلت‌دار در یک نما"
    >
      <CalendarPanel
        initialEvents={events}
        initialJalaliYear={jalaliYear}
        initialJalaliMonth={jalaliMonth}
      />
    </PageShell>
  )
}
