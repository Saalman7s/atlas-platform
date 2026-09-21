import { PageShell } from '@atlas/ui'
import { can, requireTenantPage } from '@/lib/current-user'
import { ChatPanel } from './components/chat-panel'
import { forbidden } from 'next/navigation'

export const metadata = { title: 'چت پیگیری' }

export default async function ChatPage() {
  const { user } = await requireTenantPage()

  // گیت ماژول: chat.internal.use (سرپرست) — نه شرط دستی روی roleKey. الگو از
  // app/dashboard/case-analytics/page.tsx. طبق TASKS.md این صفحه عمداً پوسته‌ی S1-M
  // است (دکمه‌ی ارسال کاری نمی‌کند)، پس مثل بقیه‌ی پوسته‌ها (laws، documents) نشان
  // «به‌زودی» هم می‌گیرد — اسپرینت ۲ طبق config/menu.ts.
  if (!(await can(user, 'chat.internal.use'))) forbidden()

  return (
    <PageShell
      title="چت پیگیری"
      description="گفت‌وگوی دونفره‌ی سرپرست و کارآموز، اختیاراً وصل به یک پرونده"
      comingSoon
      expectedSprint="۲"
    >
      <ChatPanel />
    </PageShell>
  )
}
