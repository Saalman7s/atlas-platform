import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { AssistantPanel } from './components/assistant-panel'

export const metadata = { title: 'دستیار روزانه' }

export default async function AssistantPage() {
  const user = await requireAuth()
  return (
    <PageShell
      title="دستیار برنامه‌ریز روزانه"
      description="جلسات امروز، مهلت‌های نزدیک و اقدامات عقب‌افتاده — با ترتیب پیشنهادی"
    >
      <AssistantPanel userName={user.name ?? ''} />
    </PageShell>
  )
}
