import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { CalendarPanel } from './components/calendar-panel'

export const metadata = { title: 'تقویم وکیل' }

export default async function CalendarPage() {
  await requireAuth()
  return (
    <PageShell
      title="تقویم وکیل"
      description="جلسات دادگاه، مهلت‌های قانونی، اقدامات و نوبت‌های مشاوره در یک نما"
    >
      <CalendarPanel />
    </PageShell>
  )
}
