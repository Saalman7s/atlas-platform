/**
 * Pure helpers for the "in-progress" working indicator in session-chat.
 *
 * Extracted so the filter predicate and time formatter can be tested in
 * `__checks__/working-filter.check.ts` without importing React.
 */

/**
 * Returns true when a timeline line is a pure working-state heartbeat that
 * should be suppressed from the chat message list and replaced by the
 * animated indicator at the bottom of the list instead.
 *
 * The rule: `state === 'working'` AND `text` is absent or empty.
 * `detail` is an internal progress note written by the agent (e.g.
 * "Running cd …"), never a user-facing message, so it does NOT prevent
 * suppression. Only a non-empty `text` field means "this is a real message
 * the user should read."
 *
 * Used for the elapsed-time logic only — the display filter uses the broader
 * `isStatusOnlyLine` below.
 */
export function isWorkingStatusLine(line: { state?: string; text?: string }): boolean {
  return line.state === 'working' && !line.text
}

/**
 * Returns true when a timeline line is a pure state transition with no
 * user-facing content — working, blocked, or done with no text.
 *
 * These are suppressed from the chat bubble list; the bottom indicator shows
 * the current state label (working / منتظر پاسخ / تمام‌شده) instead.
 * `detail` is an internal progress note and does NOT prevent suppression.
 */
export function isStatusOnlyLine(line: { state?: string; text?: string }): boolean {
  return (
    (line.state === 'working' || line.state === 'blocked' || line.state === 'done') &&
    !line.text
  )
}

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

function toPersianDigitsLocal(n: string): string {
  return n.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)])
}

/**
 * Format an elapsed duration (in whole seconds) as a compact Persian string.
 *   < 60 s   →  ۰۰:۴۵
 *   ≥ 60 s   →  ۱:۲۳:۴۵   (omits leading zero on the hour)
 *
 * Uses Persian digits throughout; digits are LTR data inside an RTL context
 * (wrap with `dir="ltr"` in the render).
 */
export function formatElapsedTimeFa(totalSeconds: number): string {
  const s = totalSeconds % 60
  const m = Math.floor(totalSeconds / 60) % 60
  const h = Math.floor(totalSeconds / 3600)
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  const raw = h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
  return toPersianDigitsLocal(raw)
}

/** Minimal shape of a transcript message needed for merge-key computation.
 * Kept local so this file has no runtime import (import type is stripped,
 * but tsx resolves @/ aliases via tsconfig which may not be available in
 * check scripts run from the repo root). The real type is ConsoleTranscriptMessage
 * in lib/console/types — the extra fields (files, etc.) are carried through
 * unchanged by the spread in mergeTranscriptMessages. */
interface TranscriptMessageLike {
  type: 'user' | 'assistant'
  timestamp: string
  text: string
  at?: string
}

/**
 * Stable deduplication key for a transcript message.
 * Uses `at` (full ISO) when available, falls back to `timestamp`.
 * Text is sliced to 100 chars: enough to distinguish real messages,
 * short enough to avoid issues with very long texts.
 */
function transcriptMessageKey(m: TranscriptMessageLike): string {
  return `${m.type}:${m.at ?? m.timestamp}:${m.text.slice(0, 100)}`
}

/**
 * Pure merge: returns a new array that contains all messages in `prev` plus
 * any messages in `incoming` whose key is not already in `prev`.
 * Returns `prev` unchanged (same reference) if nothing new was added, so
 * React state updates are skipped when there is nothing to do.
 *
 * Key stability: type + full timestamp + first 100 chars of text. File-only
 * turns (empty text) are keyed on type + timestamp alone, which is unique
 * within a session's transcript.
 */
export function mergeTranscriptMessages<T extends TranscriptMessageLike>(
  prev: T[],
  incoming: T[],
): T[] {
  if (incoming.length === 0) return prev
  const known = new Set(prev.map(transcriptMessageKey))
  const toAdd = incoming.filter((m) => !known.has(transcriptMessageKey(m)))
  if (toAdd.length === 0) return prev
  return [...prev, ...toAdd]
}
