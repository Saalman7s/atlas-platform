// Source (page shape): apps/vakil-yar/app/dashboard/chat/page.tsx — `PageShell`
// + a client panel. Differences: no `comingSoon`, no `SampleDataNotice`, no
// module permission gate (this app has no permission layer yet; `requireAuth`
// plus the API's own چ‌ت۲ authorization is the whole gate — see
// `lib/ai/authz.ts`).
//
// کارت ۵۲ — `PageShell` برداشته شد (تصمیم ۱۰ ی سعید). `PageShell` یک
// `Container` + `Toolbar` ی دمو۱ با تیتر و شرحِ صفحه می‌دهد؛ کارگاهِ
// تمام‌صفحه نه تیترِ صفحه دارد و نه toolbar، و `Container` ی عرض‌محدودِ
// Metronic دقیقاً همان چیزی است که سه ستون را از لبه‌ی صفحه دور می‌کند.
// تیترِ مرورگر همچنان از `metadata` می‌آید — پس چیزی گم نشده.
// انتخابِ پوسته در `components/layouts/dashboard-layout.tsx` و تابعِ
// `isWorkshopRoute` است، نه اینجا.
import { Suspense } from 'react'
import { requireAuth } from '@/lib/current-user'
import { ChatWorkspace } from './components/chat-workspace'
import { chatStrings } from './strings'

export const metadata = { title: chatStrings.pageTitle }
// The session, the conversation list and the SSE stream are all per-request.
export const dynamic = 'force-dynamic'

export default async function ChatPage() {
  await requireAuth()

  // SMO-M27: Suspense required for useSearchParams() inside ChatWorkspace.
  // بی wrapper ی جبرانی: `app/dashboard/chat/layout.tsx` ستونِ تمام‌ارتفاع را
  // می‌دهد و `WorkspaceShell` خودش سه ستون را می‌چیند.
  return (
    <Suspense fallback={null}>
      <ChatWorkspace />
    </Suspense>
  )
}
