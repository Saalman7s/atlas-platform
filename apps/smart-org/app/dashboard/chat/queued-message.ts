/**
 * Pure helpers for queued-message pinning and send-mode persistence.
 * Card SMO-M35/B.
 *
 * All business rules live here as pure (or store-only) functions so that
 * when the Metronic AI Chat template is copied over in the next wave, only
 * the JSX in session-chat.tsx and composer.tsx changes — this logic stays.
 */

import { useSyncExternalStore } from 'react'
import type { TickStatus } from './delivery-tick'

// ─── pinQueuedMessage ────────────────────────────────────────────────────────

/**
 * Returns `true` when a sent bubble should be **pinned to the bottom** of the
 * chat list (i.e. the message has not yet reached a terminal delivery state).
 *
 * Pinned ticks:   'sending' | 'sent' | 'queued'
 * Unpinned ticks: 'delivered' | 'error'  (placed in their real time position)
 *
 * `confirmedByTranscript` — fixes SMO-M53 fixes card 1 (prod bug: a sent
 * bubble stuck to the bottom forever, with the reply rendered above it). The
 * evidence-poll that sets `msg.tick` runs once, right after send, and times
 * out into 'sent'/'queued' when the delivery evidence check doesn't resolve
 * in time; nothing ever re-polls it back to 'delivered'. But the transcript
 * poll (separate mechanism) can independently confirm the same text arrived —
 * when it has, the bubble must unpin even though the raw tick never changed.
 *
 * Usage: filter `sentMessages` into `pinned` and `main` arrays before
 * rendering. Render `pinned` items after the last item in the main list
 * (and before the Status indicator block at the bottom).
 */
export function pinQueuedMessage(msg: { tick: TickStatus }, confirmedByTranscript = false): boolean {
  if (confirmedByTranscript) return false
  return msg.tick === 'sending' || msg.tick === 'sent' || msg.tick === 'queued'
}

/**
 * The tick to actually *display* for a sent bubble: once the transcript has
 * independently confirmed the message's text (see `pinQueuedMessage` above),
 * it is 'delivered' regardless of what the one-shot evidence poll left in
 * `msg.tick`.
 */
export function effectiveTick(tick: TickStatus, confirmedByTranscript: boolean): TickStatus {
  return confirmedByTranscript ? 'delivered' : tick
}

/**
 * The timestamp to sort a sent bubble by. `localAt` is the browser's
 * `Date.now()` at send time (optimistic, before any server round-trip);
 * `confirmedAt` is the server-stamped `at` of the transcript's own echo of
 * this message, once seen. Preferring the server time once available fixes
 * the SMO-M53 fixes card 1 clock-skew case: a browser clock running ahead of
 * the server stamps the bubble with a timestamp later than it really was,
 * which can sort an earlier-at reply above it. The server is authoritative
 * once it has spoken.
 */
export function sentMessageSortAt(localAt: string, confirmedAt: string | undefined): string {
  return confirmedAt ?? localAt
}

/**
 * Stable chat-timeline comparator. Sorts ascending by ISO timestamp string;
 * when two items carry the identical timestamp — including the "simultaneous"
 * case a clock-skewed or coarsely-rounded reply can produce — the user's own
 * message always sorts before a non-user item, so a reply can never render
 * above the message it is replying to.
 */
export function compareChatOrder(
  a: { at: string; isUser: boolean },
  b: { at: string; isUser: boolean },
): number {
  if (a.at !== b.at) return a.at < b.at ? -1 : 1
  if (a.isUser === b.isUser) return 0
  return a.isUser ? -1 : 1
}

// ─── Send mode store ─────────────────────────────────────────────────────────
// 'wait'   → deliver when the manager is idle (default)
// 'urgent' → send with `mode:'urgent'`; also used by the interrupt-and-send flow

export type SendMode = 'wait' | 'urgent'

const SEND_MODE_KEY = 'smart-org.chat.sendMode'

/** In-memory fallback for private-browsing / unavailable localStorage. */
let memoryMode: SendMode = 'wait'
const modeListeners = new Set<() => void>()

function readStoredMode(): SendMode {
  try {
    const v = localStorage.getItem(SEND_MODE_KEY)
    if (v === 'urgent') return 'urgent'
    return 'wait'
  } catch {
    return memoryMode
  }
}

function writeStoredMode(mode: SendMode): void {
  memoryMode = mode
  try {
    localStorage.setItem(SEND_MODE_KEY, mode)
  } catch {
    // ignore — private-browsing etc.
  }
  modeListeners.forEach((l) => l())
}

function subscribeMode(onChange: () => void): () => void {
  modeListeners.add(onChange)
  // Keep cross-tab in sync.
  window.addEventListener('storage', onChange)
  return () => {
    modeListeners.delete(onChange)
    window.removeEventListener('storage', onChange)
  }
}

/**
 * React hook: returns `[mode, setMode]`, synced with `localStorage`.
 * Safe to call from any client component; uses `useSyncExternalStore` so
 * SSR and hydration always agree (server snapshot = 'wait').
 */
export function useSendMode(): [SendMode, (mode: SendMode) => void] {
  const mode = useSyncExternalStore(subscribeMode, readStoredMode, () => 'wait' as SendMode)
  return [mode, writeStoredMode]
}

/** Read the current send mode without subscribing (for use inside callbacks). */
export function getCurrentSendMode(): SendMode {
  return readStoredMode()
}

// ─── UI strings (Persian) ────────────────────────────────────────────────────
// Not in strings.ts — that file is owned by card C.

export const queuedMessageStrings = {
  sendModeWait: 'صبر',
  sendModeWaitTitle: 'صبر تا مدیر بیکار شود (پیش‌فرض)',
  sendModeUrgent: 'فوری',
  sendModeUrgentTitle: 'ارسال فوری — بدون انتظار برای بیکاری',
  interruptAndSend: 'توقف کار و ارسال پیام',
  interrupting: 'در حال توقف…',
  interruptError: 'خطا در توقف سشن',
} as const
