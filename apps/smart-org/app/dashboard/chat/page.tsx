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

  // Card ۱۰'s compensating `<div className="flex w-full grow flex-col">` wrapper
  // is gone: card ۲۲ added `app/dashboard/layout.tsx`, whose
  // `<div className="wrapper flex grow flex-col">` is exactly the flex column the
  // `<body class="flex">` of `app/layout.tsx` needs. Keeping both would have
  // nested a second, identical flex column for no reason.
  return (
    <PageShell title={chatStrings.pageTitle} description={chatStrings.pageDescription}>
      <ChatWorkspace />
    </PageShell>
  )
}
