'use client'

// کارت ۴۵ — دو شکلِ ردیفِ ریل، هر دو کپیِ نشانه‌گذاریِ موجود:
//
// Source (ردیف گفتگو): apps/smart-org/app/dashboard/chat/components/conversation-list.tsx
//   (دکمه‌ی `flex w-full items-start gap-3 rounded-lg border p-3 text-start`،
//   آواتارِ گردِ `size-9`، عنوانِ `truncate`، خطِ تاریخ + `Badge` ی ایستگاه).
//   همان کارت آن فایل را حذف می‌کند؛ این ردیف جانشینِ آن است.
// Source (ردیف سشن): apps/smart-org/app/dashboard/console/components/session-list.tsx
//   خطوط ۵۲–۹۴ (فقط خوانده شد — مالِ کارت ۴۶ است): عنوان + `Badge` ی وضعیت،
//   خطِ ایستگاه + `cwd` ی کوتاه‌شده، `detail`، راهنمای `blocked`، زمانِ نسبی.
//
// تفاوت‌ها: هر دو ردیف کمی جمع‌وجورترند (ریل در ۳۶۰ px هم باید خوانا باشد)
// و `classifySession`/`SESSION_CLASS_BADGE` import می‌شوند، نه بازنویسی.
import { Badge, KeenIcon } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { cn } from '@/lib/utils'
import { classifySession, SESSION_CLASS_BADGE } from '@/app/dashboard/console/components/session-classify'
import { consoleStrings, relativeTimeFa, stateLabelFa } from '@/app/dashboard/console/strings'
import { compactSessionTitle, shortenCwd, type ConsoleSessionRow } from '@/app/dashboard/console/types'
import type { ConversationSummary } from '@/app/dashboard/chat/types'
import { chatStrings } from '@/app/dashboard/chat/strings'
import { railStrings } from './strings'

export interface ConversationRowProps {
  conversation: ConversationSummary
  active: boolean
  onSelect: () => void
  stationLabel: (model: string | null) => string | null
}

export function ConversationRow({ conversation, active, onSelect, stationLabel }: ConversationRowProps) {
  const label = stationLabel(conversation.model)
  return (
    <button
      type="button"
      dir="auto"
      onClick={onSelect}
      className={cn(
        'flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-start transition-colors',
        active ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-accent/60',
      )}
    >
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <KeenIcon icon="message-text-2" className="text-xs" />
      </div>
      <div className="grow overflow-hidden">
        <p dir="auto" className="truncate text-sm font-medium text-foreground">
          {conversation.title?.trim() || chatStrings.untitledConversation}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5">
          <span className="shrink-0 text-[0.6875rem] text-muted-foreground">
            {toJalaliDateTime(conversation.updatedAt)}
          </span>
          {/* کارت ۵۱: برچسب نوع — همان اندازه‌ی برچسب ایستگاه */}
          <Badge variant="secondary" appearance="light" size="sm" className="shrink-0 font-normal">
            {railStrings.kindConversation}
          </Badge>
          {label && (
            <Badge variant="secondary" appearance="light" size="sm" className="shrink-0 font-normal">
              {label}
            </Badge>
          )}
        </div>
      </div>
    </button>
  )
}

export interface SessionRowProps {
  row: ConsoleSessionRow
  active: boolean
  onSelect: () => void
  /** کارت ۵۰ (افزایشی): این سشن به گفتگوی فعال چسبیده است — نشان «متصل» نشان داده شود. */
  isAttached?: boolean
  /** کارت ۶۶: وقتی OWNER بیش از یک نمونه می‌بیند، نام نمونه کنار ایستگاه نشان داده شود. */
  showInstance?: boolean
}

export function SessionRow({ row, active, onSelect, isAttached = false, showInstance = false }: SessionRowProps) {
  const cls = classifySession(row)
  const isQuestion = cls === 'question'
  const isDisconnected = cls === 'disconnected'
  // SMO-M31/9c: `isQuestion` above (badge colour) maps EVERY `state === 'blocked'`
  // row to 'question', even one with no open `AskUserQuestion` at all — just
  // waiting for an ordinary message, no live process. No per-row `GET
  // .../question` poll exists in a list this size, so `status === 'waiting'`
  // (the CLI's own AskUserQuestion-pending flag) is the best real signal for
  // the hint line below.
  const hasOpenQuestion = row.status === 'waiting'
  const displayName = row.name ?? row.sessionId ?? ''
  const parsed = compactSessionTitle(displayName)
  return (
    <button
      type="button"
      dir="auto"
      onClick={onSelect}
      className={cn(
        'w-full rounded-lg border px-2.5 py-2 text-start transition-colors',
        active ? 'border-primary bg-primary/5' : 'border-transparent hover:bg-accent/60',
        isQuestion && !active && 'border-warning/40 bg-warning/5',
        isDisconnected && !active && 'border-destructive/40 bg-destructive/5',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        {parsed.code && (
          <span dir="ltr" className="shrink-0 font-mono text-xs font-semibold text-muted-foreground/70">
            {parsed.code}
          </span>
        )}
        <span className="truncate text-sm font-medium text-foreground">{parsed.title}</span>
        <div className="flex shrink-0 items-center gap-1">
          {/* کارت ۵۰ (افزایشی): نشان «متصل به گفتگو» */}
          {isAttached && (
            <Badge variant="primary" appearance="light" size="sm" className="font-normal">
              متصل
            </Badge>
          )}
          {/* کارت ۵۱: برچسب نوع */}
          <Badge variant="secondary" appearance="light" size="sm" className="shrink-0 font-normal">
            {railStrings.kindSession}
          </Badge>
          <Badge variant={SESSION_CLASS_BADGE[cls]} appearance="light" size="sm" className="shrink-0">
            {stateLabelFa(row.state)}
          </Badge>
        </div>
      </div>
      <div className="mt-1 flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
        <KeenIcon icon="technology-4" className="text-[0.8125rem]" />
        <span>{row.stationLabel ?? row.station}</span>
        {/* کارت ۶۶: badge ی نمونه — فقط وقتی OWNER بیش از یک نمونه می‌بیند */}
        {showInstance && row.instance && (
          <Badge variant="secondary" appearance="light" size="sm" className="shrink-0 font-mono font-normal">
            {row.instance}
          </Badge>
        )}
        <span className="opacity-60">·</span>
        <span dir="ltr" className="truncate">
          {shortenCwd(row.cwd)}
        </span>
      </div>
      {row.detail && <p className="mt-1 truncate text-xs text-muted-foreground">{row.detail}</p>}
      {hasOpenQuestion ? (
        <p dir="auto" className="mt-1 text-[0.6875rem] font-medium text-warning">
          {consoleStrings.blockedHint}
        </p>
      ) : (
        row.state === 'blocked' && (
          <p dir="auto" className="mt-1 text-[0.6875rem] text-muted-foreground">
            {consoleStrings.waitingForMessage}
          </p>
        )
      )}
      <p dir="auto" className="mt-1 text-[0.625rem] text-muted-foreground/80">
        {relativeTimeFa(row.startedAt)}
      </p>
    </button>
  )
}
