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
 * Usage: filter `sentMessages` into `pinned` and `main` arrays before
 * rendering. Render `pinned` items after the last item in the main list
 * (and before the Status indicator block at the bottom).
 */
export function pinQueuedMessage(msg: { tick: TickStatus }): boolean {
  return msg.tick === 'sending' || msg.tick === 'sent' || msg.tick === 'queued'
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
