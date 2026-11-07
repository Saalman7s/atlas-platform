'use client'

// side-panel/index.tsx — کارت ۵۳
//
// پنل کناری کارگاه: فقط وقتی گفتگوی فعال به یک سشن کنسول چسبیده است
// (`attachedSessionRow` غیر null). سه اصل:
//   ۱. «محیط» — از همان `row` که ریل قبلاً poll کرده (بدون fetch جدید).
//   ۲. «تغییرات» — از `useConsoleTimeline` که SSE را می‌خواند.
//   ۳. «کانتکست» — SMO-M36/C: `row.contextTokens` (سرویس از دنباله‌ی
//      transcript می‌دهد) در سربرگ کارت «محیط»؛ نبودِ عدد ⇒ هیچ چیز.
//
// 🔴 بسته‌ی «۳۰-ب» (ابزارها/دانلود فایل) ساخته نمی‌شود — هیچ placeholder.
//
// SMO-M36/D2 (سعید ۰۸/۱۸): عنوان متنی + دکمه‌ی ✕ جایش را به ردیف آیکونی داد
// (idiom ی layout-15 ی starter-kit: `Button variant="ghost" mode="icon"` با
// `PanelRightOpen/Close`): دکمه‌ی سایدبار جمع/پهن می‌کند (حالت همان
// `smart-org.sidePanel.open` ی localStorage) و دکمه‌ی فایل‌ها فعلاً بی‌کار با
// tooltip. «جمع» یعنی ستون باریکِ فقط-آیکون، نه ناپدید شدن — پیش از این
// پنلِ بسته‌شده هیچ دکمه‌ای برای باز شدن دوباره نداشت. بدنه‌ی پنل (SSE ی
// timeline و poll ی تسک‌ها/دستیارها) در حالت جمع mount نمی‌شود. جداکننده‌ی
// زیر سربرگ (border-b) حذف شد.
import { useSyncExternalStore } from 'react'
import { Files, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardToolbar,
  ScrollArea,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@atlas/ui'
import { cn } from '@/lib/utils'
import { classifySession, SESSION_CLASS_BADGE } from '@/app/dashboard/console/components/session-classify'
import { stateLabelFa, relativeTimeFa, toPersianDigits } from '@/app/dashboard/console/strings'
import { useConsoleTimeline, type TimelineStatus } from '@/lib/console/use-console-timeline'
import { useConsoleTasks } from '@/lib/console/use-console-tasks'
import { useConsoleSubagents } from '@/lib/console/use-console-subagents'
import type { ConsoleSessionRow } from '@/app/dashboard/console/types'
import { TaskListCard } from '../task-list-card'
import { SessionActions, type ConnStatus } from '../session-actions'
import { SubagentListCard } from './subagent-list-card'
import { sidePanelStrings } from './strings'
import { contextSize } from './context-size'
import { buildEnvironmentRows, orderTimeline, truncateTimelineText } from './utils'

// توابع خالص را re-export می‌کنیم تا check.ts از `../index` بخواند.
export type { EnvironmentRow, TruncatedText } from './utils'
export { buildEnvironmentRows, orderTimeline, truncateTimelineText } from './utils'

// ─── کلید localStorage ───────────────────────────────────────────────────────
const STORAGE_KEY = 'smart-org.sidePanel.open'

// حالت در حافظه — وقتی localStorage در دسترس نیست (پنجره‌ی خصوصی و…)
// دکمه همچنان کار کند.
let memoryOpen = true
const listeners = new Set<() => void>()

function readStoredOpen(): boolean {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    if (val === null) return memoryOpen // پیش‌فرض: باز
    return val === 'true'
  } catch {
    return memoryOpen
  }
}

function writeStoredOpen(open: boolean): void {
  memoryOpen = open
  try {
    localStorage.setItem(STORAGE_KEY, String(open))
  } catch {
    // write failed — ignore (private browsing etc.)
  }
  listeners.forEach((l) => l())
}

function subscribeStoredOpen(onChange: () => void): () => void {
  listeners.add(onChange)
  window.addEventListener('storage', onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onChange)
  }
}

// ─── هوک مدیریت حالت باز/بسته ─────────────────────────────────────────────

/**
 * حالت باز/بسته‌ی پنل، همگام با localStorage. `useSyncExternalStore` به‌جای
 * `useEffect` + setState: سرور «باز» می‌بیند، کلاینت مقدار ذخیره‌شده را —
 * بی رندر آبشاری (`react-hooks/set-state-in-effect`).
 */
export function useSidePanelOpen(): [boolean, (v: boolean) => void] {
  const open = useSyncExternalStore(subscribeStoredOpen, readStoredOpen, () => true)
  return [open, writeStoredOpen]
}

// ─── زیر‌جزء: نشان وضعیت اتصال ─────────────────────────────────────────────

function ConnBadge({ status }: { status: TimelineStatus }) {
  switch (status) {
    case 'idle':
      return null
    case 'connecting':
      return (
        <Badge variant="secondary" appearance="light" size="sm">
          {sidePanelStrings.timelineConnecting}
        </Badge>
      )
    case 'live':
      return (
        <Badge variant="success" appearance="light" size="sm">
          زنده
        </Badge>
      )
    case 'disconnected':
      return (
        <Badge variant="destructive" appearance="light" size="sm">
          {sidePanelStrings.timelineDisconnected}
        </Badge>
      )
    case 'closed-done':
      return (
        <Badge variant="outline" appearance="light" size="sm">
          {sidePanelStrings.timelineClosedDone}
        </Badge>
      )
    case 'closed-stopped':
      return (
        <Badge variant="outline" appearance="light" size="sm">
          {sidePanelStrings.timelineClosedStopped}
        </Badge>
      )
    case 'error':
      return (
        <Badge variant="destructive" appearance="light" size="sm">
          {sidePanelStrings.timelineError}
        </Badge>
      )
    default:
      return null
  }
}

// ─── پراپ‌های اصلی ───────────────────────────────────────────────────────────

export interface WorkspaceSidePanelProps {
  /** ردیف سشن چسبیده — از `consoleSessions` که ریل poll می‌کند. */
  row: ConsoleSessionRow
  /**
   * SMO-M36/D2: پنل جمع است (فقط ردیف آیکونی). موبایل (Sheet) همیشه false.
   */
  collapsed?: boolean
  /** دکمه‌ی سایدبار — جمع/پهن (دسکتاپ) یا بستن Sheet (موبایل). */
  onToggleCollapsed: () => void
  /**
   * SMO-M31/11d: بعد از موفقیت عملیات‌های write در SessionActions، به والد
   * خبر می‌دهد تا ریل را re-poll کند.
   */
  onSessionMutated?: () => void
}

// ─── کامپوننت اصلی ───────────────────────────────────────────────────────────

export function WorkspaceSidePanel({
  row,
  collapsed = false,
  onToggleCollapsed,
  onSessionMutated,
}: WorkspaceSidePanelProps) {
  const toggleLabel = collapsed ? sidePanelStrings.expandPanel : sidePanelStrings.collapsePanel
  return (
    <div
      className="flex h-full flex-col overflow-hidden border-s border-border bg-background"
      data-slot="workshop-side-panel-inner"
      data-collapsed={collapsed || undefined}
    >
      {/* سربرگ: ردیف آیکونی (جمع ⇒ ستونی) */}
      <TooltipProvider>
        <div
          className={cn(
            'flex shrink-0 gap-1 p-2',
            collapsed ? 'flex-col items-center' : 'items-center',
          )}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                mode="icon"
                size="sm"
                aria-label={toggleLabel}
                aria-expanded={!collapsed}
                onClick={onToggleCollapsed}
              >
                {/* RTL: پنل در سمت چپ است؛ در LTR آینه می‌شود. */}
                {collapsed ? (
                  <PanelLeftOpen className="size-4 ltr:-scale-x-100" />
                ) : (
                  <PanelLeftClose className="size-4 ltr:-scale-x-100" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              {toggleLabel}
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              {/* دکمه‌ی disabled رویداد pointer ندارد — tooltip روی span */}
              <span tabIndex={0} className="inline-flex rounded-md">
                <Button
                  variant="ghost"
                  mode="icon"
                  size="sm"
                  disabled
                  aria-label={sidePanelStrings.filesLabel}
                  className="pointer-events-none"
                >
                  <Files className="size-4" />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="text-xs">
              {sidePanelStrings.filesSoon}
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>

      {/* TODO (SMO): فایل‌های این گفتگو — هنوز مدل/API ی فهرست فایل‌های سشن نیست. */}
      {!collapsed && <SidePanelBody row={row} onSessionMutated={onSessionMutated} />}
    </div>
  )
}

/** بدنه‌ی پنل — فقط وقتی پهن است mount می‌شود (SSE و poll ها همراهش). */
function SidePanelBody({
  row,
  onSessionMutated,
}: Pick<WorkspaceSidePanelProps, 'row' | 'onSessionMutated'>) {
  // کارت ۶۶: instance اختیاری — ردیف بی instance سرور defaultInstanceKey() می‌گذارد.
  const { lines, status } = useConsoleTimeline(row.station, row.id, row.instance)
  const sessionActive = row.state !== 'done' && row.state !== 'stopped'
  const { tasks, loading: tasksLoading, errorMessage: tasksError } = useConsoleTasks(
    row.station,
    row.id,
    row.instance,
    sessionActive,
  )
  const { subagents, loading: subagentsLoading, errorMessage: subagentsError } = useConsoleSubagents(
    row.station,
    row.id,
    row.instance,
    sessionActive,
  )
  const envRows = buildEnvironmentRows(row)
  const timelineRows = orderTimeline(lines, 50)

  const sessionClass = classifySession(row)
  const ctx = contextSize(row.contextTokens)
  const badgeVariant = SESSION_CLASS_BADGE[sessionClass]

  // SMO-M31/11d: TimelineStatus → ConnStatus (idle نشان داده نمی‌شود)
  const connStatus: ConnStatus | undefined = status === 'idle' ? undefined : (status as ConnStatus)

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 px-4 pb-4">
        {/* ─── بخش «محیط» ─────────────────────────── */}
        <Card>
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm">
              {sidePanelStrings.envSectionTitle}
            </CardTitle>
            <CardToolbar className="gap-2">
              {ctx && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        dir="ltr"
                        tabIndex={0}
                        className={cn('text-xs font-medium tabular-nums', ctx.toneClass)}
                        aria-label={`${sidePanelStrings.contextLabel}: ${ctx.full}`}
                      >
                        {ctx.compact}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="bottom" className="text-xs">
                      {`${sidePanelStrings.contextLabel}: ${ctx.full}`}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
              <Badge variant={badgeVariant} appearance="light" size="sm">
                {stateLabelFa(row.state)}
              </Badge>
            </CardToolbar>
          </CardHeader>
          <CardContent className="pb-4">
            <dl className="flex flex-col gap-2">
              {envRows.map((r) => (
                <div key={r.label} className="flex flex-col gap-0.5">
                  <dt className="text-[0.7rem] uppercase tracking-wide text-muted-foreground">
                    {r.label}
                  </dt>
                  <dd
                    dir={r.ltr ? 'ltr' : undefined}
                    className={cn(
                      'min-w-0 break-words text-sm text-foreground',
                      r.ltr && 'text-start font-mono text-xs',
                    )}
                  >
                    {/* زمان شروع را قبل از نمایش فرمت می‌کنیم */}
                    {r.label === sidePanelStrings.labelStartedAt
                      ? relativeTimeFa(Number(r.value))
                      : r.value}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        {/* ─── SMO-M31/11d: نوار اقدام‌ها — بالای تسک‌ها ──── */}
        <Card>
          <CardContent className="pt-4 pb-4">
            <SessionActions
              row={row}
              onSessionMutated={onSessionMutated}
              connStatus={connStatus}
              variant="panel"
              showInfo={false}
            />
          </CardContent>
        </Card>

        {/* ─── بخش «تسک‌ها» (کارت SMO-M31/11c) ────── */}
        <Card>
          <CardContent className="pt-4 pb-4">
            <TaskListCard tasks={tasks} loading={tasksLoading} errorMessage={tasksError} />
          </CardContent>
        </Card>

        {/* ─── بخش «دستیارها» (کارت SMO-M35/F) ───── */}
        <SubagentListCard subagents={subagents} loading={subagentsLoading} errorMessage={subagentsError} />

        {/* ─── بخش «تغییرات» ──────────────────────── */}
        <Card>
          <CardHeader className="pb-2 pt-4">
            <CardTitle className="text-sm">
              {sidePanelStrings.timelineSectionTitle}
            </CardTitle>
            <CardToolbar>
              <ConnBadge status={status} />
            </CardToolbar>
          </CardHeader>
          <CardContent className="pb-4">
            {timelineRows.length === 0 ? (
              <p className="text-xs text-muted-foreground">{sidePanelStrings.timelineEmpty}</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {timelineRows.map((line, i) => {
                  const detail = line.detail ? truncateTimelineText(line.detail) : null
                  const text = line.text ? truncateTimelineText(line.text) : null
                  return (
                    <li key={`${line.at}-${i}`} className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        {line.state && (
                          <Badge variant="secondary" appearance="light" size="sm">
                            {stateLabelFa(line.state)}
                          </Badge>
                        )}
                        <span className="text-[0.65rem] text-muted-foreground" dir="ltr">
                          {toPersianDigits(new Date(line.at).toLocaleTimeString('fa-IR'))}
                        </span>
                      </div>
                      {detail && (
                        <p
                          className="min-w-0 break-words text-xs text-muted-foreground"
                          title={detail.truncated ? detail.full : undefined}
                        >
                          {detail.short}
                        </p>
                      )}
                      {text && (
                        <p
                          className="min-w-0 break-words text-xs text-foreground"
                          title={text.truncated ? text.full : undefined}
                        >
                          {text.short}
                        </p>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>

      </div>
    </ScrollArea>
  )
}
