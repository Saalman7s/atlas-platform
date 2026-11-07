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
  /** SMO-M35/H — stable JSONL uuid; used as key when present (see below). */
  uuid?: string
}

/**
 * Stable deduplication key for a transcript message.
 *
 * When the message carries a `uuid` (SMO-M35/H — set server-side by the new
 * `transcript.js`), that uuid is the key: it is stable across polls and
 * uniquely identifies the JSONL line, so two messages with identical text in
 * the same minute never collapse into one.
 *
 * Without `uuid` (old server or optimistic message), falls back to exactly
 * the original `type:timestamp:text.slice(0,100)` shape so the existing
 * `__checks__/working-filter.check.ts` assertions and all callers that relied
 * on the old key continue to pass without change.
 */
export function transcriptMessageKey(m: TranscriptMessageLike): string {
  if (m.uuid) return `uuid:${m.uuid}`
  return `${m.type}:${m.timestamp}:${m.text.slice(0, 100)}`
}

/**
 * Normalise paragraph separators so that `\r\n` line endings and accidental
 * runs of 3+ newlines (which some tool outputs produce) don't prevent a
 * contiguous-paragraph match in `isCoveredBySseLines`.
 */
function normaliseParaSep(text: string): string {
  return text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n')
}

/**
 * Returns true when a transcript message's text is already covered by an SSE
 * timeline line, so the transcript entry should NOT render as an extra bubble.
 *
 * Four deduplication layers (each sufficient alone):
 *  1. Exact text match against confirmed SSE line texts.
 *  2. Trimmed text match — handles trailing-whitespace differences between
 *     the transcript and timeline representations of the same content.
 *  3. Full-ISO timestamp match — when the transcript message carries `at`
 *     and an SSE line has the same `at`, they are definitively the same event.
 *  4. Contiguous paragraph-run match — the CLI emits each assistant text block
 *     as a separate transcript entry, but the timeline joins all blocks of the
 *     same turn with `\n\n` into one line.  A chunk that equals a contiguous
 *     run of one or more `\n\n`-separated paragraphs within a timeline line is
 *     already represented by that combined bubble and must not render again.
 *     Implementation: `('\n\n' + lineTrim + '\n\n').includes('\n\n' + chunkTrim + '\n\n')`
 *     after normalising `\r\n` and collapsing runs of 3+ newlines.
 *     Reuses `confirmedTrimmed` — no extra set needed.
 *
 * Pure (no side-effects, no React) — testable in check scripts.
 */
export function isCoveredBySseLines(
  mText: string,
  confirmedExact: ReadonlySet<string>,
  confirmedTrimmed: ReadonlySet<string>,
  sseLineAts?: ReadonlySet<string>,
  mAt?: string,
): boolean {
  if (!mText) return false
  if (confirmedExact.has(mText)) return true
  const chunkTrim = mText.trim()
  if (chunkTrim && confirmedTrimmed.has(chunkTrim)) return true
  if (mAt && sseLineAts && sseLineAts.has(mAt)) return true
  // Layer 4: contiguous paragraph-run check.
  // Only fire for chunks that are non-empty and for lines that contain \n\n
  // (single-paragraph lines are already covered by layer 2 above).
  if (chunkTrim) {
    const needle = '\n\n' + normaliseParaSep(chunkTrim) + '\n\n'
    for (const line of confirmedTrimmed) {
      // Skip single-paragraph lines (covered by layer 2) — but must check for
      // both \n\n and \r\n variants before normalisation.
      if (!line.includes('\n\n') && !line.includes('\r\n')) continue
      const haystack = '\n\n' + normaliseParaSep(line) + '\n\n'
      if (haystack.includes(needle)) return true
    }
  }
  return false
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
