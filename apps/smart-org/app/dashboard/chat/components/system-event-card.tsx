'use client'

/**
 * system-event-card.tsx — renders a `ConsoleTranscriptEvent` using
 * `presentEvent` from `system-event.ts` and `CollapsibleCard` from
 * `collapsible-system-card.tsx` (SMO-M35/I).
 *
 * No `switch (kind)` here — all kind-specific logic lives in `presentEvent`.
 * JSX only decides how to render `PresentedEvent.display` and `qaPairs`.
 */

import type { ConsoleTranscriptEvent } from '@/lib/console/types'
import { CollapsibleCard } from './collapsible-system-card'
import { presentEvent } from '../system-event'
import { chatStrings } from '../strings'
import { textDir } from '../text-dir'

/** Small centred pill — same tokens as the "قطع شد" separator already used
 * in session-chat.tsx (line ~1289). */
function CentredLine({ text }: { text: string }) {
  return (
    <div className="flex justify-center py-2">
      <span className="rounded-full bg-muted/50 px-3 py-0.5 text-[0.6875rem] text-muted-foreground">
        {text}
      </span>
    </div>
  )
}

/** Render one Q/A pair from a `qa` event. */
function QaPair({ question, answer }: { question: string; answer: string }) {
  return (
    <div className="space-y-1">
      {question && (
        <div className="text-[0.6875rem] text-muted-foreground">
          <span className="font-medium">{chatStrings.eventQaQuestion}:</span>{' '}
          <span dir={textDir(question)}>{question}</span>
        </div>
      )}
      {answer && (
        <div className="rounded bg-muted/40 px-2 py-1 text-[0.6875rem]" dir={textDir(answer)}>
          <span className="font-medium text-muted-foreground">{chatStrings.eventQaAnswer}: </span>
          {answer}
        </div>
      )}
    </div>
  )
}

/**
 * Renders a transcript system event as either a collapsible card or a small
 * centred line, depending on `presentEvent(ev).display`.
 */
export function SystemEventCard({ ev }: { ev: ConsoleTranscriptEvent }) {
  const presented = presentEvent(ev)

  if (presented.display === 'line') {
    return <CentredLine text={presented.summary} />
  }

  return (
    <CollapsibleCard
      icon={presented.icon}
      summary={presented.summary}
      badge={presented.badge}
      variant={presented.variant}
    >
      {/* qa: render Q/A pairs */}
      {presented.qaPairs && presented.qaPairs.length > 0 ? (
        <div className="space-y-2">
          {presented.qaPairs.map((pair, i) => (
            <QaPair key={i} question={pair.question} answer={pair.answer} />
          ))}
        </div>
      ) : ev.body ? (
        /* all other kinds: render body as preformatted text */
        <div
          className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-[0.6875rem]"
          dir={textDir(ev.body)}
        >
          {ev.body}
        </div>
      ) : null}
    </CollapsibleCard>
  )
}
