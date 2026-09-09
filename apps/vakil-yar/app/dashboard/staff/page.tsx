import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { StaffPanel } from './components/staff-panel'

export const metadata = { title: 'کارکنان و دسترسی‌ها' }

export default async function StaffPage() {
  await requireAuth()
  return (
    <PageShell
      title="کارکنان و دسترسی‌ها"
      description="تعریف منشی و کارمند دفتر با انتخاب دستی قابلیت‌ها — فهرست قابلیت‌ها از موتور دسترسی خوانده می‌شود"
    >
      <StaffPanel />
    </PageShell>
  )
}
