import { Suspense } from 'react'
import { requireAuth } from '@/lib/current-user'
import { AssistantClient } from './components/assistant-client'

export const metadata = { title: 'دستیار هوشمند' }

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ chat?: string }>
}) {
  await requireAuth()
  const sp = await searchParams
  const chatId = sp.chat ?? null
  return (
    <Suspense>
      <AssistantClient initialChatId={chatId} />
    </Suspense>
  )
}
