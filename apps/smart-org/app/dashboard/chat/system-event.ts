/**
 * system-event.ts — pure (no JSX, no React) helpers for rendering
 * `ConsoleTranscriptEvent` items in the chat transcript (SMO-M35/I).
 *
 * Single source of truth for `kind` → visual appearance mapping so no
 * `switch (kind)` ever appears in JSX.
 */

import type { ConsoleTranscriptEvent } from '@/lib/console/types'
import { chatStrings } from './strings'

/** What `presentEvent` returns — everything `system-event-card.tsx` needs. */
export interface PresentedEvent {
  icon: string
  variant: 'default' | 'error' | 'warning'
  summary: string
  badge?: string
  /** `'line'`: render as a small centred pill (no card); `'card'`: full card. */
  display: 'line' | 'card'
  /** For `qa` events: parsed Q/A pairs extracted from `body`. */
  qaPairs?: { question: string; answer: string }[]
}

/** Truncate a string to `max` chars, appending '…' if clipped. */
function trunc(s: string, max: number): string {
  return s.length > max ? s.slice(0, max) + '…' : s
}

/**
 * Parse a `qa` event body into Q/A pairs.
 * The body format (session-console `lib/transcript.js`) uses
 * "Q: …\nA: …" or "سؤال: …\nجواب: …" markers; pairs are separated by
 * blank lines. Falls back to treating the entire body as one question
 * with no answer when parsing fails.
 */
function parseQaPairs(body: string): { question: string; answer: string }[] {
  const pairs: { question: string; answer: string }[] = []
  const blocks = body.split(/\n{2,}/)
  for (const block of blocks) {
    const lines = block.trim().split('\n')
    let q = ''
    let a = ''
    for (const line of lines) {
      const qMatch = line.match(/^(?:Q|سؤال):\s*(.*)/)
      const aMatch = line.match(/^(?:A|جواب|پاسخ):\s*(.*)/)
      if (qMatch) q = qMatch[1] ?? ''
      else if (aMatch) a = aMatch[1] ?? ''
      else if (!q) q = line
      else a = (a ? a + '\n' : '') + line
    }
    if (q || a) pairs.push({ question: q.trim(), answer: a.trim() })
  }
  return pairs.length > 0 ? pairs : [{ question: body.trim(), answer: '' }]
}

/**
 * Map a `ConsoleTranscriptEvent` to its display properties.
 * No React, no imports from `@atlas/ui` — pure data transformation.
 */
export function presentEvent(ev: ConsoleTranscriptEvent): PresentedEvent {
  switch (ev.kind) {
    case 'hook_warning':
      return {
        icon: 'information-3',
        variant: 'warning',
        summary: chatStrings.eventHookWarning + (ev.title ? ': ' + trunc(ev.title, 60) : ''),
        display: 'card',
      }

    case 'qa': {
      const count = ev.meta?.count
      const badge = typeof count === 'number' ? String(count) : undefined
      return {
        icon: 'questionnaire-tablet',
        variant: 'default',
        summary: chatStrings.eventQa,
        badge,
        display: 'card',
        qaPairs: ev.body ? parseQaPairs(ev.body) : undefined,
      }
    }

    case 'message_out': {
      const dest = trunc(ev.title, 40)
      return {
        icon: 'send',
        variant: 'default',
        summary: `${chatStrings.eventMessageOut} ${dest}`,
        display: 'card',
      }
    }

    case 'agent_spawned': {
      const badge = typeof ev.meta?.subagent_type === 'string'
        ? (ev.meta.subagent_type as string)
        : undefined
      return {
        icon: 'technology-4',
        variant: 'default',
        summary: `${chatStrings.eventAgentSpawned}: ${trunc(ev.title, 60)}`,
        badge,
        display: 'card',
      }
    }

    case 'slash_command': {
      // A slash command with no body output is not worth a full card.
      const hasBody = !!ev.body?.trim()
      return {
        icon: 'code',
        variant: 'default',
        summary: `${chatStrings.eventSlashCommand} ${ev.title}`,
        display: hasBody ? 'card' : 'line',
      }
    }

    case 'away_summary':
      return {
        icon: 'notification-status',
        variant: 'default',
        summary: chatStrings.eventAwaySummary,
        display: 'card',
      }

    case 'compact_summary':
      return {
        icon: 'arrows-circle',
        variant: 'default',
        summary: chatStrings.eventCompactSummary,
        display: 'card',
      }

    case 'interrupted':
      return {
        icon: 'information-3',
        variant: 'default',
        summary: chatStrings.eventInterrupted,
        display: 'line',
      }

    default:
      return {
        icon: 'information-2',
        variant: 'default',
        summary: ev.title ?? String((ev as { kind: string }).kind),
        display: 'card',
      }
  }
}

/**
 * Remove events that are already represented by a displayed message,
 * preventing double-display (card's 🔴 rule §5).
 *
 * An event is considered a duplicate when:
 *  - its `uuid` matches a displayed message's `uuid`, OR
 *  - its `body` is non-empty and matches a displayed message's `text` exactly.
 *
 * Pure (no side-effects).
 */
export function dedupeEventsAgainstMessages(
  events: ConsoleTranscriptEvent[],
  displayedMessages: ReadonlyArray<{ uuid?: string; text: string }>,
): ConsoleTranscriptEvent[] {
  if (events.length === 0 || displayedMessages.length === 0) return events
  const msgUuids = new Set(displayedMessages.map((m) => m.uuid).filter(Boolean) as string[])
  const msgTexts = new Set(displayedMessages.map((m) => m.text).filter(Boolean))
  return events.filter((ev) => {
    if (ev.uuid && msgUuids.has(ev.uuid)) return false
    if (ev.body && msgTexts.has(ev.body)) return false
    return true
  })
}
