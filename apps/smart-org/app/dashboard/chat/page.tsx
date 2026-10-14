// Source (page shape): apps/vakil-yar/app/dashboard/chat/page.tsx — `PageShell`
// + a client panel. Differences: no `comingSoon`, no `SampleDataNotice`, no
// module permission gate (this app has no permission layer yet; `requireAuth`
// plus the API's own چ‌ت۲ authorization is the whole gate — see
// `lib/ai/authz.ts`).
//
// `layout: 'demo1'` (config/settings.config.ts) — this page introduces no
// second layout; it renders inside `PageShell`'s Metronic `Container` +
// `Toolbar`, same as every other page in the platform.
import { requireAuth } from '@/lib/current-user'
import { PageShell } from '@atlas/ui'
import { ChatWorkspace } from './components/chat-workspace'
import { chatStrings } from './strings'

export const metadata = { title: chatStrings.pageTitle }
// The session, the conversation list and the SSE stream are all per-request.
export const dynamic = 'force-dynamic'

export default async function ChatPage() {
  await requireAuth()

  return (
    <PageShell title={chatStrings.pageTitle} description={chatStrings.pageDescription}>
      <ChatWorkspace />
    </PageShell>
  )
}
