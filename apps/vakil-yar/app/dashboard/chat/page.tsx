import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { ChatPanel } from './components/chat-panel'

export const metadata = { title: 'چت پیگیری' }

export default async function ChatPage() {
  await requireAuth()
  return (
    <PageShell title="چت پیگیری" description="گفت‌وگوی دونفره‌ی سرپرست و کارآموز، اختیاراً وصل به یک پرونده">
      <ChatPanel />
    </PageShell>
  )
}
