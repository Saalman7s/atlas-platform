import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { AttendancePanel } from './components/attendance-panel'

export const metadata = { title: 'حضور و غیاب' }

export default async function AttendancePage() {
  await requireAuth()
  return (
    <PageShell title="حضور و غیاب" description="ثبت ورود و خروج پرسنل و گزارش ماهانه‌ی جلالی">
      <AttendancePanel />
    </PageShell>
  )
}
