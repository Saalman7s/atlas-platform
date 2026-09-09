import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { FinancePanel } from './components/finance-panel'

export const metadata = { title: 'حساب مالی' }

export default async function FinancePage() {
  await requireAuth()
  return (
    <PageShell
      title="حساب مالی"
      description="درآمد و هزینه‌ی دفتر، حق‌الوکاله‌ی موکلین و حساب پرسنل با تاریخ جلالی"
    >
      <FinancePanel />
    </PageShell>
  )
}
