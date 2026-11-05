'use client'
// تصمیم سعید ۱۴۰۵/۰۸/۱۴ — محوریت سشن‌های CLI.
// این کامپوننت به‌جای گفتگوها، سشن‌های مدیرهای هوشمند را در سایدبار نشان می‌دهد.
// - داده از همان `useConsoleSessions` ای که `SessionRail` مصرف می‌کرد.
// - کلیک → `/dashboard/chat?s=<triple-key>` (همان URL که قبلاً از ریل باز می‌شد).
// - گیت دسترسی: `useConsoleAccess` — کسی که امروز سشنی نمی‌دید، باز هم نبیند.
// - حالت جمع‌شده‌ی سایدبار: `forceShow=false` → پنهان.
// - نام بخش: «مدیرهای هوشمند» (نه «سشن‌ها» — تصمیم سعید در همین کارت).
// - کارت SMO-M27: ردیف‌های فشرده‌تر + Tooltip جزئیات + اسکرول طبیعی.
import { Suspense, useCallback, useMemo } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { useConsoleAccess } from '@/components/layouts/console-access-context'
import { KeenIcon } from '@atlas/ui'
import { useConsoleSessions } from '@/components/session-rail/use-console-sessions'
import { classifySession, SESSION_CLASS_BADGE } from '@/app/dashboard/console/components/session-classify'
import { relativeTimeFa, stateLabelFa } from '@/app/dashboard/console/strings'
import { compactSessionTitle, shortenCwd, type ConsoleSessionRow } from '@/app/dashboard/console/types'
import { cn } from '@/lib/utils'
import { NewSessionButton } from '@/app/dashboard/chat/components/new-session/new-session-button'
import type { NewSessionResult } from '@/app/dashboard/chat/components/new-session/hooks'

// ---- ردیف فشرده -------------------------------------------------------
// یک خط، حداکثر ۳۶px ارتفاع. نقطه‌ی وضعیت رنگی + نام truncate + Tooltip.
const STATUS_DOT: Record<
  'question' | 'disconnected' | 'active' | 'calm',
  string
> = {
  active:       'bg-success',
  question:     'bg-warning',
  disconnected: 'bg-destructive',
  calm:         'bg-secondary-foreground/40',
}

interface CompactRowProps {
  row: ConsoleSessionRow
  active: boolean
  onSelect: () => void
  showInstance: boolean
}

function CompactRow({ row, active, onSelect, showInstance }: CompactRowProps) {
  const cls = classifySession(row)
  const dotColor = STATUS_DOT[cls]
  const displayName = row.name ?? row.sessionId ?? row.id ?? '—'
  const parsed = compactSessionTitle(displayName)
  const stationLabel = showInstance && row.instance
    ? `${row.station} · ${row.instance}`
    : row.station

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            dir="auto"
            onClick={onSelect}
            className={cn(
              'flex h-9 w-full items-center gap-2 rounded-md px-2.5 text-start transition-colors',
              active
                ? 'bg-primary/10 text-primary'
                : 'text-foreground hover:bg-accent/60',
            )}
          >
            {/* نقطه‌ی وضعیت */}
            <span
              className={cn('size-1.5 shrink-0 rounded-full', dotColor)}
              aria-label={stateLabelFa(row.state)}
            />
            {/* کد سشن — همیشه دیده می‌شود؛ تیتر truncate می‌شود */}
            {parsed.code && (
              <span
                dir="ltr"
                className="shrink-0 font-mono text-[0.6875rem] font-semibold text-muted-foreground/70"
              >
                {parsed.code}
              </span>
            )}
            {/* نام/عنوان */}
            <span className="min-w-0 flex-1 truncate text-xs font-medium">
              {parsed.title}
            </span>
            {/* SMO-M32/4 (سعید ۰۸/۱۴): done ⇒ فقط یک تیک در دایره کنار نام */}
            {row.state === 'done' && (
              <span className="shrink-0" title={stateLabelFa(row.state)} aria-label={stateLabelFa(row.state)}><KeenIcon icon="check-circle" className="text-sm text-success" /></span>
            )}
          </button>
        </TooltipTrigger>
        {/* SMO-M27 — Bug #2 fix: TooltipContent default variant is 'dark'
            (bg-zinc-950 text-white). The page-scoped CSS variable
            --muted-foreground is a dark gray that disappears on that
            background. Use explicit white/opacity values so the text is
            always readable regardless of theme. */}
        <TooltipContent side="right" className="max-w-xs space-y-1 text-xs">
          <p className="font-medium">{displayName}</p>
          <p className="text-white/70">{stationLabel}</p>
          {row.cwd && (
            <p dir="ltr" className="font-mono text-[0.6875rem] text-white/60">
              {shortenCwd(row.cwd, 60)}
            </p>
          )}
          {row.detail && (
            <p className="text-white/70">{row.detail}</p>
          )}
          <p className="text-white/50">{relativeTimeFa(row.startedAt)}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// ---- کامپوننت اصلی ----------------------------------------------------
function SidebarSessionsInner({ forceShow = false }: { forceShow?: boolean }) {
  const { isCollapsed } = useSidebar()
  const showConsole = useConsoleAccess()
  const router = useRouter()
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const isChatPage = pathname.startsWith('/dashboard/chat')
  const activeSKey = isChatPage ? (searchParams.get('s') ?? null) : null

  const { visibility, sessions, loading, instances, stationErrors, failedInstances } = useConsoleSessions()

  const sortedSessions = useMemo(() => {
    const activeStates = ['working', 'running', 'blocked']
    const activeSessions = sessions.filter(s => activeStates.includes(s.state || ''))
    const otherSessions = sessions.filter(s => !activeStates.includes(s.state || ''))

    activeSessions.sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0))
    otherSessions.sort((a, b) => (b.startedAt ?? 0) - (a.startedAt ?? 0))

    return [...activeSessions, ...otherSessions]
  }, [sessions])

  const handleCreated = useCallback((result: NewSessionResult) => {
    // ناوبری به سشن تازه‌ساخته‌شده — الگوی کلید: instance:station:short
    const short = result.mode === 'wake' ? result.short : result.shortId
    const station = result.station
    if (station && short) {
      // instance در نتیجه اگر موجود نبود (قدیمی‌ترها)، اولین نمونه را می‌گیریم
      const inst = result.instance ?? instances[0] ?? ''
      const tripleKey = `${inst}:${station}:${short}`
      router.push(`/dashboard/chat?s=${encodeURIComponent(tripleKey)}`)
    }
  }, [router, instances])

  if (isCollapsed && !forceShow) return null
  if (!showConsole) return null
  if (visibility === 'hidden') return null

  const showInstanceBadge = instances.length > 1

  return (
    <div className="flex min-h-0 flex-1 flex-col border-t border-border pb-2">
      <div className="flex shrink-0 items-center justify-between gap-1 px-5 py-2.5">
        <p className="text-[0.6875rem] font-medium uppercase text-muted-foreground/70">
          مدیرهای هوشمند
        </p>
        <NewSessionButton compact onCreated={handleCreated} instances={instances} />
      </div>

      {/* ناحیه‌ی اسکرول‌پذیر — min-h-0 flex-1 تا والد ارتفاع بدهد */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2">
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
          <p className="px-2 py-1.5 text-xs text-muted-foreground">سشنی وجود ندارد — با + یک سشن تازه بسازید</p>
        )}

        <div className="space-y-0.5">
          {sortedSessions.map((row) => {
            const tripleKey = `${row.instance ?? ''}:${row.station}:${row.id ?? ''}`
            return (
              <CompactRow
                key={tripleKey}
                row={row}
                active={activeSKey === tripleKey}
                onSelect={() => router.push(`/dashboard/chat?s=${encodeURIComponent(tripleKey)}`)}
                showInstance={showInstanceBadge}
              />
            )
          })}
        </div>
      </div>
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
