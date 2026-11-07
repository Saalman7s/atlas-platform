'use client'

// Source: vendor/metronic/metronic-tailwind-react-concepts/app/ai/components/chat-message.tsx
// (Metronic 9.5.0 AI Chat — SMO-M36/A). `ChatMessageFrame` is that file's
// avatar + bubble + action bar + time markup, token for token, so every bubble
// of this page (the gateway `MessageBubble` here, and session-chat's timeline,
// sent, pinned and transcript bubbles) is drawn by ONE component instead of
// five hand-kept copies. Differences from upstream, all deliberate:
//  · RTL: upstream's physical classes are made logical — the tail corner
//    `rounded-br-sm`/`rounded-bl-sm` → `rounded-ee-sm`/`rounded-es-sm` (still
//    the bottom corner next to the avatar), the streaming cursor's `ml-1` →
//    `ms-1`; `flex-row-reverse` + `items-end` were already direction-neutral,
//    so the assistant sits at the start (right) and the user at the end;
//  · upstream's own `renderContent()` mini-parser is NOT copied — this page
//    already renders assistant text through `<Markdown>` / `SystemTagsView`
//    (React elements only) and the user's text as plain paragraphs with a
//    per-paragraph `textDir`; the frame only takes `children`;
//  · avatars: `AvatarImage` with `/media/avatars/300-2.png` and the `online`
//    `AvatarStatus` are fabricated content — kept as TODO, icon fallbacks;
//  · action bar: only «کپی» is real. Thumbs up/down, share, regenerate and
//    «more» have no data model or API behind them — TODO below;
//  · upstream's toolbar button class `dark:bg-zinc-800` paints every button
//    permanently in dark mode (a missing `hover:`) — fixed to
//    `dark:hover:bg-zinc-800`;
//  · `min-w-0` on the column and the bubble — not upstream; without it a long
//    unbroken token (a path, a URL) widens the column past the thread.
//
// The earlier source of the bubble pair (chat-sheet.tsx `message.in` /
// `message.out` in metronic-tailwind-react-demos) is superseded by this file.
import { useState, type ReactNode } from 'react'
import { Bot, Copy, User } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, Badge, Button, KeenIcon } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { cn } from '@/lib/utils'
import { Markdown } from '../markdown'
import { chatStrings, chatErrorMessage, toPersianDigits } from '../strings'
import { textDir, splitParagraphs } from '../text-dir'
import { stateLabelFa } from '@/app/dashboard/console/strings'
import { parseMessageEvents, type ChatMessageRow } from '../types'

export type ChatMessageSide = 'user' | 'assistant'

/** Upstream's toolbar button: ghost icon button, 28px, muted → foreground. */
const ACTION_BUTTON_CLASS =
  'size-7 h-7 text-muted-foreground hover:bg-zinc-100 hover:text-foreground dark:hover:bg-zinc-800'

/**
 * The assistant action bar under a bubble's text (upstream: `{!isUser &&
 * !isStreaming && <div className="flex items-center gap-1 mt-3 pt-3 border-t
 * border-border">…`). Copy is the only action with something real behind it.
 */
export function ChatMessageActions({ text }: { text: string }) {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(chatStrings.copied)
    } catch {
      toast.error(chatStrings.copyFailed)
    }
  }

  return (
    <div className="mt-3 flex items-center gap-1 border-t border-border pt-3">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className={ACTION_BUTTON_CLASS}
        onClick={() => void handleCopy()}
        title={chatStrings.copyMessage}
        aria-label={chatStrings.copyMessage}
      >
        <Copy className="size-3.5" />
      </Button>
      {/* TODO (Metronic): ThumbsUp / ThumbsDown — no feedback model for an
          answer exists. */}
      {/* TODO (Metronic): Share2 (`navigator.share`) — no decision yet on
          sharing session content outside the panel. */}
      {/* TODO (Metronic): RotateCcw «Regenerate» — a console session cannot
          re-run a single answer. */}
      {/* TODO (Metronic): MoreHorizontal «More options» — nothing to put in it yet. */}
    </div>
  )
}

export interface ChatMessageFrameProps {
  side: ChatMessageSide
  /** The bubble's body — Markdown, plain paragraphs, file tiles, … */
  children: ReactNode
  /** Under the text, inside the bubble (upstream: the assistant action bar). */
  actions?: ReactNode
  /** Under the bubble, outside it (upstream: the timestamp). Ticks go here too. */
  meta?: ReactNode
  /** Upstream's blinking cursor while an answer is still streaming in. */
  streaming?: boolean
  /** Extra classes for the bubble itself (e.g. an error border). */
  bubbleClassName?: string
}

export function ChatMessageFrame({
  side,
  children,
  actions,
  meta,
  streaming = false,
  bubbleClassName,
}: ChatMessageFrameProps) {
  const isUser = side === 'user'

  return (
    <div className={cn('flex items-start gap-3 py-4', isUser && 'flex-row-reverse')}>
      {isUser ? (
        <Avatar className="size-9">
          {/* TODO (Metronic): <AvatarImage src={toAbsoluteUrl('/media/avatars/300-2.png')} alt="@reui" />
              and <AvatarIndicator className="-end-1.5 -top-1.5"><AvatarStatus variant="online" className="size-2.5" /></AvatarIndicator>
              — no fabricated faces, no presence data. */}
          <AvatarFallback>
            <User className="size-4" />
          </AvatarFallback>
        </Avatar>
      ) : (
        <Avatar className="size-8 shrink-0">
          <AvatarFallback className="bg-primary/10">
            <Bot className="size-4 text-primary" />
          </AvatarFallback>
        </Avatar>
      )}

      <div className={cn('flex min-w-0 flex-1 flex-col gap-1', isUser && 'items-end')}>
        <div
          className={cn(
            'group relative min-w-0 rounded-2xl px-5 py-3.5 text-sm shadow-sm',
            isUser
              ? 'max-w-[85%] rounded-ee-sm bg-primary text-primary-foreground'
              : 'max-w-[90%] rounded-es-sm bg-muted/50 text-foreground',
            bubbleClassName,
          )}
        >
          <div className="text-sm">{children}</div>
          {streaming && !isUser && <span className="ms-1 inline-block h-4 w-2 animate-pulse bg-current" />}
          {actions}
        </div>
        {meta && <span className="flex items-center gap-1 px-1 text-xs text-muted-foreground">{meta}</span>}
      </div>
    </div>
  )
}

/** `۱۴۰۵/۰۷/۲۲ — ۱۴:۰۳` → `۱۴:۰۳`; never `toLocaleTimeString` directly. */
function jalaliTime(value: string): string {
  const parts = toJalaliDateTime(value).split(' — ')
  return parts[1] ?? parts[0]
}

function ToolLine({ name, data }: { name: string; data?: unknown }) {
  const [open, setOpen] = useState(false)

  // Card ۵۰: `session_state` tool events from the console bridge are shown as
  // a compact single line (state label + detail), never with the full JSON
  // expand toggle — they carry no actionable detail, only status text.
  if (name === 'session_state') {
    const d = data as { state?: string; detail?: string } | null | undefined
    const label = stateLabelFa(d?.state)
    const detail = d?.detail ?? ''
    return (
      <div className="my-0.5 flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
        <KeenIcon icon="pulse" className="text-[0.6rem]" />
        <span>{label}</span>
        {detail && <span className="opacity-70">— {detail}</span>}
      </div>
    )
  }

  const detail = data === undefined ? null : typeof data === 'string' ? data : JSON.stringify(data, null, 2)
  return (
    <div className="my-1 rounded-md border border-dashed border-border bg-muted/40 px-2.5 py-1.5">
      <div className="flex items-center gap-2">
        <KeenIcon icon="setting-2" className="text-xs text-muted-foreground" />
        <span className="text-xs text-muted-foreground">{chatStrings.toolLine}</span>
        <span dir="ltr" className="font-mono text-xs text-foreground">
          {name}
        </span>
        {detail && (
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="ms-auto text-[0.6875rem] text-muted-foreground hover:text-foreground"
          >
            {open ? chatStrings.hideToolDetails : chatStrings.showToolDetails}
          </button>
        )}
      </div>
      {open && detail && (
        <pre dir="ltr" className="mt-1.5 max-h-48 overflow-auto text-start font-mono text-[0.6875rem] leading-5 text-muted-foreground">
          {detail}
        </pre>
      )}
    </div>
  )
}

export interface MessageBubbleProps {
  message: ChatMessageRow
  /** true while this message's own stream is still open in this tab. */
  isStreaming?: boolean
}

export function MessageBubble({ message, isStreaming = false }: MessageBubbleProps) {
  const isUser = message.role === 'USER'
  const { toolEvents, error, station, console: consoleOrigin } = parseMessageEvents(message.events)
  // A row left STREAMING with nobody streaming it (page reloaded mid-answer,
  // gateway crashed) is a visibly unfinished message — never an empty bubble.
  const stale = message.status === 'STREAMING' && !isStreaming
  const failed = message.status === 'ERROR'
  const hasText = message.content.trim().length > 0

  return (
    <ChatMessageFrame
      side={isUser ? 'user' : 'assistant'}
      streaming={isStreaming && hasText}
      bubbleClassName={cn((failed || stale) && 'border border-destructive/40')}
      actions={!isUser && !isStreaming && hasText ? <ChatMessageActions text={message.content} /> : undefined}
      meta={
        <span className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1.5">
            <span>{jalaliTime(message.createdAt)}</span>
            {/* TODO (Metronic): the `read`/`CheckCheck` double-tick — a second
                human reader does not exist in this chat. */}
            {/* Card ۵۰: console-origin messages never produce a UsageRecord —
                showing "۰ توکن" looks like a bug. Replace with a one-line note. */}
            {!isUser && !consoleOrigin && message.outputTokens > 0 && (
              <Badge variant="secondary" appearance="light" size="sm" className="font-normal">
                {toPersianDigits(message.outputTokens)} {chatStrings.tokens}
              </Badge>
            )}
            {/* Card 42 (row 3) — station that actually answered, from
                `events.station`. Absent on older rows and non-pool routes. */}
            {!isUser && station && !consoleOrigin && (
              <Badge variant="secondary" appearance="light" size="sm" className="font-normal text-muted-foreground">
                {chatStrings.stationLabel}: {station}
              </Badge>
            )}
          </span>
          {/* Card ۵۰: console source line — replaces the gateway-charge counter. */}
          {!isUser && consoleOrigin && (
            <span dir="auto" className="text-[0.6875rem]">
              {chatStrings.consoleNoGatewayCharge}
              {' · '}
              <span dir="ltr" className="font-mono">
                {consoleOrigin.station}/{consoleOrigin.short}
              </span>
            </span>
          )}
        </span>
      }
    >
      {toolEvents.length > 0 && !isUser && (
        <div className="mb-1.5">
          {toolEvents.map((tool, index) => (
            <ToolLine key={index} name={tool.name} data={tool.data} />
          ))}
        </div>
      )}

      {isUser ? (
        // The user's own text is not Markdown — plain text, soft breaks kept.
        // SMO-M30: render paragraph-by-paragraph so each paragraph gets its
        // own direction.  Single-paragraph messages (the common case) render
        // as before but with a computed dir instead of dir="auto".
        splitParagraphs(message.content).length > 1 ? (
          <div className="space-y-2">
            {splitParagraphs(message.content).map((para, i) => (
              <p key={i} dir={textDir(para)} className="whitespace-pre-wrap leading-7">
                {para}
              </p>
            ))}
          </div>
        ) : (
          <p dir={textDir(message.content)} className="whitespace-pre-wrap leading-7">
            {message.content}
          </p>
        )
      ) : hasText ? (
        <Markdown text={message.content} />
      ) : null}

      {!hasText && (failed || stale) && (
        <p dir="rtl" className="text-xs leading-6">
          {failed ? chatStrings.failedMessage : chatStrings.unfinishedMessage}
        </p>
      )}

      {!hasText && isStreaming && (
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-1.5 animate-pulse rounded-full bg-current" />
          {chatStrings.writing}
        </span>
      )}

      {(failed || stale) && hasText && (
        <p dir="rtl" className="mt-1.5 text-xs text-destructive">
          {failed ? chatStrings.failedMessage : chatStrings.unfinishedMessage}
        </p>
      )}

      {error?.message && (
        <p dir={textDir(chatErrorMessage(error.code, error.message))} className="mt-1.5 text-xs text-destructive">
          {chatErrorMessage(error.code, error.message)}
        </p>
      )}
    </ChatMessageFrame>
  )
}
