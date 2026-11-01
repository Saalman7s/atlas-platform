// /dashboard/console — card ۲۸ (chat pack), read-only. Layout source:
// `../chat/page.tsx` (`PageShell` + a client workspace, `force-dynamic`).
//
// 🔴 The role check below is this PAGE's own posture, on top of (not
// instead of) the hidden `404` gate every `app/api/console/**` route
// enforces server-side (`getConsoleGate`, card ۲۹) — a MEMBER who types
// this URL directly must see the SAME "یافت نشد" the API already gives
// their `fetch` calls, not a page that renders and then fails quietly.
// Device-pin enrollment (the gate's OTHER denial reason) is NOT checked
// here: that can only be told apart from "unauthorized" by actually
// calling the gate, so it is left to the client workspace's first
// `/api/console/sessions` call — a 404 there, for a user this page has
// already vetted as OWNER/PlatformAdmin, can only mean "no pinned device
// yet", and the workspace renders the enrollment card for exactly that.
import { notFound } from 'next/navigation'
import { PageShell } from '@atlas/ui'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { scopeFor } from '@/lib/console/auth'
import { consoleStrings } from './strings'
import { ConsoleWorkspace } from './components/console-workspace'

export const metadata = { title: consoleStrings.pageTitle }
export const dynamic = 'force-dynamic'

// کارت ۶۶: گیت از DB، نه JWT — «قاعده‌ی کارت ۶۰». scopeFor تصمیم می‌گیرد؛
// هیچ مقایسه‌ی role==='OWNER' ی تازه در این فایل نیست.
// null ⇒ notFound() (همان رفتار سابق OWNER-only، با دامنه‌ی گسترده‌تر).
export default async function ConsolePage() {
  const user = await requireAuth()
  const dbUser = await db.user.findUnique({ where: { id: user.id }, select: { linuxUser: true } })
  const scope = scopeFor({
    role: user.role ?? 'MEMBER',
    isPlatformAdmin: Boolean(user.isPlatformAdmin),
    linuxUser: dbUser?.linuxUser ?? null,
  })
  if (!scope) notFound()

  return (
    <PageShell title={consoleStrings.pageTitle} description={consoleStrings.pageDescription}>
      <ConsoleWorkspace />
    </PageShell>
  )
}
