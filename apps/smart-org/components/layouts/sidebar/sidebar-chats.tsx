'use client'
// تصمیم سعید ۱۴۰۵/۰۸/۱۴ — محوریت سشن‌های CLI.
// این کامپوننت به‌جای گفتگوها، سشن‌های مدیرهای هوشمند را در سایدبار نشان می‌دهد.
// - داده از همان `useConsoleSessions` ای که `SessionRail` مصرف می‌کرد.
// - کلیک → `/dashboard/chat?s=<triple-key>` (همان URL که قبلاً از ریل باز می‌شد).
// - گیت دسترسی: `useConsoleAccess` — کسی که امروز سشنی نمی‌دید، باز هم نبیند.
// - حالت جمع‌شده‌ی سایدبار: `forceShow=false` → پنهان.
// - نام بخش: «مدیرهای هوشمند» (نه «سشن‌ها» — تصمیم سعید در همین کارت).
// - کارت SMO-M27: ردیف‌های فشرده‌تر + Tooltip جزئیات + اسکرول طبیعی.
// - SMO-M36/B (Layout 4): ستون دوم سایدبار demo4 است، پس ردیف‌ها و سرتیتر
//   همان کلاس‌های منوی آن ستون را گرفتند (vendor/metronic/.../demo4/components/
//   sidebar-menu-default.tsx): برچسب `uppercase text-xs font-medium
//   text-muted-foreground/70`، ردیف `h-8 text-sm` با `hover:bg-background
//   hover:text-primary` و حالت انتخاب `bg-background text-primary font-medium`.
//   پیش از این ردیف `text-xs` بود و کد سشن ۱۱px — ریزتر از قالب.
//   Tooltip ها `side="left"`: در RTL محتوا سمت چپ است و `right` از لبه‌ی
//   صفحه بیرون می‌زد.
// - SMO-M36/D1 (سعید ۰۸/۱۸): بالت رنگی ⇒ یک آیکون حالت پیش از نام
//   (`session-status.ts` نگاشت خالص، `session-status-icon.tsx` نمایش)؛ ردیف
//   همیشه RTL و نام داخل `<bdi>` تا نام انگلیسی هم از راست بنشیند و چینش
//   ردیف را برنگرداند؛ فیلتر فعال/آرشیو + مرتب‌سازی (`sidebar-filter-menu.tsx`)
//   با ذخیره در `localStorage` (`sidebar-prefs-store.ts`).
// - SMO-M36/E1: «در حال کار» با زیرعامل (`row.busy`)، آرشیو ۵روزه، و دکمه‌ی
//   «ادامه» روی ردیف آرشیو ⇒ همان `WakeDialog` ی کنسول (`/api/console/actions/
//   wake` ⇒ `claude respawn <id>` — همان sessionId، نه fork ی `--resume`).
import { Suspense, useCallback, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  KeenIcon,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@atlas/ui'
import { useSidebar } from '@/hooks/use-sidebar'
import { useConsoleAccess } from '@/components/layouts/console-access-context'
import { useConsoleSessions } from '@/components/session-rail/use-console-sessions'
import { relativeTimeFa, stateLabelFa } from '@/app/dashboard/console/strings'
import { compactSessionTitle, shortenCwd, type ConsoleSessionRow } from '@/app/dashboard/console/types'
import { WakeDialog } from '@/app/dashboard/console/_actions/wake-dialog'
import { cn } from '@/lib/utils'
import { NewSessionButton } from '@/app/dashboard/chat/components/new-session/new-session-button'
import type { NewSessionResult } from '@/app/dashboard/chat/components/new-session/hooks'
import { contextSize } from '@/app/dashboard/chat/components/side-panel/context-size'
import { SidebarFilterMenu } from './sidebar-filter-menu'
import { useSidebarPrefs } from './sidebar-prefs-store'
import {
  canResumeFromArchive,
  handedOffKeys,
  isArchivedSession,
  isBusy,
  lastActivityOf,
  sessionRowKey,
  sessionStatusIcon,
  sortSessions,
} from './session-status'
import { SessionStatusIconView } from './session-status-icon'

// ---- ردیف فشرده -------------------------------------------------------
// یک خط، ۳۲px ارتفاع (`h-8` ی منوی demo4). آیکون حالت + نام truncate + Tooltip.
interface CompactRowProps {
  row: ConsoleSessionRow
  active: boolean
  onSelect: () => void
  showInstance: boolean
  handedOff: boolean
  /** E1: فقط برای ردیف آرشیو که `canResumeFromArchive` است */
  onResume?: () => void
}

function CompactRow({ row, active, onSelect, showInstance, handedOff, onResume }: CompactRowProps) {
  const statusIcon = sessionStatusIcon(row, handedOff)
  const baseLabel = isBusy(row) && row.state !== 'working'
    ? `${stateLabelFa(row.state)} · زیرعامل در حال کار`
    : stateLabelFa(row.state)
  const statusLabel = handedOff ? `${baseLabel} · تحویل به جانشین` : baseLabel
  const displayName = row.name ?? row.sessionId ?? row.id ?? '—'
  const parsed = compactSessionTitle(displayName)
  // SMO-M36/C: اندازه‌ی context — نبودِ عدد ⇒ هیچ چیز
  const ctx = contextSize(row.contextTokens)
  const stationLabel = showInstance && row.instance
    ? `${row.stationLabel ?? row.station} · ${row.instance}`
    : row.stationLabel ?? row.station

  const rowEl = (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={onSelect}
            className={cn(
              'flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-start text-sm transition-colors',
              active
                ? 'bg-background font-medium text-primary'
                : 'text-accent-foreground hover:bg-background hover:text-primary',
            )}
          >
            {/* SMO-M36/D1: تنها نشانه‌ی حالت، پیش از نام */}
            <SessionStatusIconView icon={statusIcon} label={statusLabel} />
            {/* کد سشن — همیشه دیده می‌شود؛ تیتر truncate می‌شود */}
            {parsed.code && (
              <span
                dir="ltr"
                className="shrink-0 font-mono text-xs font-semibold text-muted-foreground/70"
              >
                {parsed.code}
              </span>
            )}
            {/* نام/عنوان */}
            {/* SMO-M36/D1: جهت ردیف از والد (RTL)؛ `<bdi>` فقط متن را ایزوله
                می‌کند ⇒ نام انگلیسی هم از راست، بی برگرداندن چینش ردیف. */}
            <span className="min-w-0 flex-1 truncate text-start">
              <bdi>{parsed.title}</bdi>
            </span>
            {/* SMO-M36/C: عدد فشرده‌ی context؛ عدد کامل در Tooltip ردیف */}
            {ctx && (
              <span
                dir="ltr"
                className={cn('shrink-0 text-xs font-medium tabular-nums', ctx.toneClass)}
                aria-label={ctx.full}
              >
                {ctx.compact}
              </span>
            )}
          </button>
        </TooltipTrigger>
        {/* SMO-M27 — Bug #2 fix: TooltipContent default variant is 'dark'
            (bg-zinc-950 text-white). The page-scoped CSS variable
            --muted-foreground is a dark gray that disappears on that
            background. Use explicit white/opacity values so the text is
            always readable regardless of theme. */}
        <TooltipContent side="left" className="max-w-xs space-y-1 text-xs">
          <p className="font-medium"><bdi>{displayName}</bdi></p>
          <p className="text-white/70">{statusLabel}</p>
          <p className="text-white/70">{stationLabel}</p>
          {row.cwd && (
            <p dir="ltr" className="font-mono text-xs text-white/60">
              {shortenCwd(row.cwd, 60)}
            </p>
          )}
          {row.detail && (
            <p className="text-white/70">{row.detail}</p>
          )}
          {ctx && (
            <p className="text-white/70">{`کانتکست: ${ctx.full}`}</p>
          )}
          <p className="text-white/50">{`ساخت: ${relativeTimeFa(row.startedAt)}`}</p>
          {row.lastActivityAt !== undefined && (
            <p className="text-white/50">{`آخرین فعالیت: ${relativeTimeFa(lastActivityOf(row))}`}</p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )

  if (!onResume) return rowEl
  // دکمه‌ی «ادامه» هم‌سطح ردیف (نه درون آن — button تو در تو نامعتبر است)
  return (
    <div className="flex items-center gap-0.5">
      <div className="min-w-0 flex-1">{rowEl}</div>
      <button
        type="button"
        onClick={onResume}
        title="ادامه"
        aria-label={`ادامه‌ی ${displayName}`}
        className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-background hover:text-primary"
      >
        {/* SMO-M36/F: KeenIcon; RTL ⇒ «جلو» به چپ است */}
        <KeenIcon icon="black-left" className="text-sm ltr:rotate-180" />
      </button>
    </div>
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

  const prefs = useSidebarPrefs()
  // E1: ردیف آرشیوی که دیالوگ «ادامه» برایش باز است
  const [resumeRow, setResumeRow] = useState<ConsoleSessionRow | null>(null)
  const handedOff = useMemo(() => handedOffKeys(sessions), [sessions])
  const { visibleSessions, archivedCount } = useMemo(() => {
    const active: typeof sessions = []
    const archived: typeof sessions = []
    for (const row of sessions) {
      ;(isArchivedSession(row, handedOff.has(sessionRowKey(row))) ? archived : active).push(row)
    }
    return {
      visibleSessions: sortSessions(prefs.view === 'archived' ? archived : active, prefs.sort, handedOff),
      archivedCount: archived.length,
    }
  }, [sessions, handedOff, prefs.view, prefs.sort])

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
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-1 ps-2.5 pe-1 pb-2.5 lg:ps-3.5">
        <p className="text-xs font-medium uppercase text-muted-foreground/70">
          مدیرهای هوشمند
        </p>
        <div className="flex shrink-0 items-center gap-0.5">
          <SidebarFilterMenu prefs={prefs} />
          <NewSessionButton compact onCreated={handleCreated} instances={instances} />
        </div>
      </div>

      {/* ناحیه‌ی اسکرول‌پذیر — min-h-0 flex-1 تا والد ارتفاع بدهد */}
      <div className="kt-scrollable-y-hover min-h-0 flex-1 overflow-y-auto pe-1 lg:ps-1">
        {/* هشدار نمونه‌های بی‌دسترس */}
        {failedInstances.map((fi) => (
          <p key={`fi:${fi.instance}`} dir="auto" className="px-2.5 py-0.5 text-xs text-destructive">
            {`کنسول ${fi.instance} در دسترس نیست`}
          </p>
        ))}
        {stationErrors.map((row) => (
          <p key={`se:${row.station}`} dir="auto" className="px-2.5 py-0.5 text-xs text-destructive">
            {row.stationLabel ?? row.station}
          </p>
        ))}

        {loading && sessions.length === 0 && (
          <p className="px-2.5 py-1.5 text-sm text-muted-foreground">در حال بارگذاری…</p>
        )}

        {!loading && sessions.length === 0 && (
          <p className="px-2.5 py-1.5 text-sm text-muted-foreground">سشنی وجود ندارد — با + یک سشن تازه بسازید</p>
        )}

        {!loading && sessions.length > 0 && visibleSessions.length === 0 && (
          <p className="px-2.5 py-1.5 text-sm text-muted-foreground">
            {prefs.view === 'archived' ? 'سشن آرشیوشده‌ای نیست' : `سشن فعالی نیست${archivedCount > 0 ? ` — ${archivedCount} سشن در آرشیو` : ''}`}
          </p>
        )}

        <div className="space-y-px">
          {visibleSessions.map((row) => {
            const tripleKey = sessionRowKey(row)
            return (
              <CompactRow
                key={tripleKey}
                row={row}
                active={activeSKey === tripleKey}
                onSelect={() => router.push(`/dashboard/chat?s=${encodeURIComponent(tripleKey)}`)}
                showInstance={showInstanceBadge}
                handedOff={handedOff.has(tripleKey)}
                onResume={
                  prefs.view === 'archived' && canResumeFromArchive(row)
                    ? () => setResumeRow(row)
                    : undefined
                }
              />
            )
          })}
        </div>
      </div>
      {resumeRow?.id && (
        <WakeDialog
          open
          onOpenChange={(next) => {
            if (!next) setResumeRow(null)
          }}
          station={resumeRow.station}
          short={resumeRow.id}
          name={resumeRow.name ?? resumeRow.sessionId ?? resumeRow.id}
          state={stateLabelFa(resumeRow.state)}
          cwd={shortenCwd(resumeRow.cwd)}
          instance={resumeRow.instance}
        />
      )}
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
