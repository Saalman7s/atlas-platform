'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/chat-sheet.tsx
// (the `message.in` / `message.out` bubble pair, its avatar+bubble markup and
// its time line). Differences from upstream, all deliberate:
//  · upstream renders its text with `dangerouslySetInnerHTML` — replaced by
//    `<Markdown>` (React elements only, see markdown.tsx);
//  · upstream's `read` double-check (`CheckCheck`) has no meaning here: there
//    is no second human to read the message. Kept commented out below rather
//    than deleted, per the card's rule about Metronic elements;
//  · upstream's `justify-end`/`justify-start` are already logical properties,
//    so in this RTL page the incoming (assistant) bubble lands at the start
//    and the outgoing (user) bubble at the end with no change;
//  · `AvatarImage` with `/media/avatars/300-*.png` is fabricated content —
//    replaced by an initial/icon fallback, no fake faces.
import { useState } from 'react'
import { Avatar, AvatarFallback, Badge, KeenIcon } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { cn } from '@/lib/utils'
import { Markdown } from '../markdown'
import { chatStrings, chatErrorMessage, toPersianDigits } from '../strings'
import { textDir, splitParagraphs } from '../text-dir'
import { stateLabelFa } from '@/app/dashboard/console/strings'
import { parseMessageEvents, type ChatMessageRow } from '../types'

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
    <div className={cn('flex items-end gap-3', isUser ? 'justify-end' : 'justify-start')}>
      {!isUser && (
        <Avatar className="size-8 shrink-0">
          {/* TODO (Metronic): <AvatarImage src={toAbsoluteUrl('/media/avatars/300-5.png')} /> —
              no fabricated avatar images in this app. */}
          <AvatarFallback className="bg-primary/10 text-primary">
            <KeenIcon icon="technology-4" className="text-sm" />
          </AvatarFallback>
        </Avatar>
      )}

      <div className={cn('flex max-w-[88%] flex-col gap-1 sm:max-w-[78%]', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'rounded-lg px-3.5 py-2.5 text-sm shadow-xs',
            isUser ? 'bg-primary text-primary-foreground' : 'bg-accent/50 text-foreground',
            (failed || stale) && 'border border-destructive/40',
          )}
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
        </div>

        <div className="flex flex-col gap-0.5 px-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[0.6875rem] text-muted-foreground">{jalaliTime(message.createdAt)}</span>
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
          </div>
          {/* Card ۵۰: console source line — replaces the gateway-charge counter. */}
          {!isUser && consoleOrigin && (
            <p dir="auto" className="text-[0.6875rem] text-muted-foreground">
              {chatStrings.consoleNoGatewayCharge}
              {' · '}
              <span dir="ltr" className="font-mono">
                {consoleOrigin.station}/{consoleOrigin.short}
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
