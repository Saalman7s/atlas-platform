'use client'
// تصمیم سعید ۱۴۰۵/۰۸/۱۴ — محوریت سشن‌های CLI.
// این کامپوننت به‌جای گفتگوها، سشن‌های مدیرهای هوشمند را در سایدبار نشان می‌دهد.
// - داده از همان `useConsoleSessions` ای که `SessionRail` مصرف می‌کرد.
// - کلیک → `/dashboard/chat?s=<triple-key>` (همان URL که قبلاً از ریل باز می‌شد).
// - گیت دسترسی: `useConsoleAccess` — کسی که امروز سشنی نمی‌دید، باز هم نبیند.
// - حالت جمع‌شده‌ی سایدبار: `forceShow=false` → پنهان.
// - نام بخش: «مدیرهای هوشمند» (نه «سشن‌ها» — تصمیم سعید در همین کارت).
import { Suspense } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ScrollArea } from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { useConsoleAccess } from '@/components/layouts/console-access-context'
import { useConsoleSessions } from '@/components/session-rail/use-console-sessions'
import { SessionRow } from '@/components/session-rail/rail-rows'

function SidebarSessionsInner({ forceShow = false }: { forceShow?: boolean }) {
  const { isCollapsed } = useSidebar()
  const showConsole = useConsoleAccess()
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const isChatPage = pathname.startsWith('/dashboard/chat')
  const activeSKey = isChatPage ? (searchParams.get('s') ?? null) : null

  const { visibility, sessions, loading, instances, stationErrors, failedInstances } = useConsoleSessions()

  if (isCollapsed && !forceShow) return null
  if (!showConsole) return null
  if (visibility === 'hidden') return null

  const showInstanceBadge = instances.length > 1

  return (
    <div className="border-t border-border pb-2">
      <div className="flex items-center justify-between gap-1 px-5 py-2.5">
        <p className="text-[0.6875rem] font-medium uppercase text-muted-foreground/70">
          مدیرهای هوشمند
        </p>
      </div>

      <ScrollArea className="max-h-72" viewportClassName="px-3">
        {/* هشدار نمونه‌های بی‌دسترس */}
        {failedInstances.map((fi) => (
          <p key={`fi:${fi.instance}`} dir="auto" className="px-2 py-0.5 text-[0.6875rem] text-destructive">
            {`کنسول ${fi.instance} در دسترس نیست`}
          </p>
        ))}
        {stationErrors.map((row) => (
          <p key={`se:${row.station}`} dir="auto" className="px-2 py-0.5 text-[0.6875rem] text-destructive">
            {row.station}
          </p>
        ))}

        {loading && sessions.length === 0 && (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">در حال بارگذاری…</p>
        )}

        {!loading && sessions.length === 0 && (
          <p className="px-2 py-1.5 text-xs text-muted-foreground">سشنی وجود ندارد</p>
        )}

        <div className="space-y-0.5">
          {sessions.map((row) => {
            const tripleKey = `${row.instance ?? ''}:${row.station}:${row.id ?? ''}`
            return (
              <SessionRow
                key={tripleKey}
                row={row}
                active={activeSKey === tripleKey}
                onSelect={() => router.push(`/dashboard/chat?s=${encodeURIComponent(tripleKey)}`)}
                showInstance={showInstanceBadge}
              />
            )
          })}
        </div>
      </ScrollArea>
    </div>
  )
}

export function SidebarChats({ forceShow = false }: { forceShow?: boolean }) {
  return (
    <Suspense fallback={null}>
      <SidebarSessionsInner forceShow={forceShow} />
    </Suspense>
  )
}
