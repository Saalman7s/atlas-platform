import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { ChecklistPanel } from './components/checklist-panel'

export const metadata = { title: 'چک‌لیست اقدامات' }

export default async function ChecklistPage() {
  await requireAuth()
  return (
    <PageShell
      title="چک‌لیست اقدامات"
      description="اقدامات تعریف‌شده برای کارآموزان، درصد پیشرفت و درصد عقب‌ماندگی — یک عدد، در هر دو پنل"
    >
      <ChecklistPanel />
    </PageShell>
  )
}
