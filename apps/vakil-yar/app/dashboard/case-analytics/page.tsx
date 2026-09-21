import { PageShell } from '@atlas/ui'
import { can, requireTenantPage } from '@/lib/current-user'
import { getCaseAnalytics } from '@/lib/analytics/case-analytics-service'
import { AnalyticsPanel } from './components/analytics-panel'
import { forbidden } from 'next/navigation'

export const metadata = { title: 'آنالیز پرونده' }

export default async function CaseAnalyticsPage() {
  const { user, tenantId } = await requireTenantPage()

  // گیت ماژول (spec S1-K): case.report.chart (طرح طلایی) یا case.report.personal
  // (کارآموز طلایی) — هرکدام کافی است (OR)، نه شرط دستی روی roleKey/planKey. الگو از
  // app/dashboard/checklist/page.tsx (S1-L) کپی شده.
  const canViewReport = (await can(user, 'case.report.chart')) || (await can(user, 'case.report.personal'))
  if (!canViewReport) forbidden()

  const analytics = await getCaseAnalytics(user, tenantId)

  return (
    <PageShell
      title="آنالیز پرونده"
      description="تفکیک پرونده‌ها بر اساس نوع دعوا، دادگاه و مجتمع، شهر، وضعیت، نتیجه و سال ورود/مختومه"
    >
      <AnalyticsPanel data={analytics} />
    </PageShell>
  )
}
