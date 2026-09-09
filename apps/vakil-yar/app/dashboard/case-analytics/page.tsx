import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { AnalyticsPanel } from './components/analytics-panel'

export const metadata = { title: 'آنالیز پرونده' }

export default async function CaseAnalyticsPage() {
  await requireAuth()
  return (
    <PageShell
      title="آنالیز پرونده"
      description="تفکیک پرونده‌ها بر اساس نوع دعوا، دادگاه و مجتمع، وضعیت، نتیجه و سال ورود"
    >
      <AnalyticsPanel />
    </PageShell>
  )
}
