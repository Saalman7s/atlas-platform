/**
 * Pure helpers for rendering timeline lines in the session chat.
 * Card SMO-M35/K.
 *
 * Keeps all display logic out of JSX so the upcoming Metronic template
 * copy only needs to swap markup.
 */

// Persian detection regex — copied from activity-status.ts; kept local so
// each file is independently checkable without cross-imports.
const PERSIAN_RE = /[؀-ۿ]/

/**
 * States that produce a meaningful pill label when they appear without text.
 * working/blocked/done are already filtered out by isStatusOnlyLine before
 * the render loop — this list covers the remaining visible state transitions.
 */
const PILL_STATES = new Set(['stopped', 'failed'])

/** Render mode for a timeline line. */
export type LineRenderMode = 'hidden' | 'pill' | 'bubble'

/**
 * Decide how to render a single timeline line.
 *
 * - 'hidden' — render nothing (null): state-only lines for unknown/idle states,
 *   and lines whose only content is English tool output (card C already shows
 *   that in the status indicator at the bottom of the chat).
 * - 'pill'   — compact centred state label (stopped/failed with no text).
 * - 'bubble' — full assistant bubble with optional secondary detail text.
 */
export function renderableLine(line: { state?: string; text?: string; detail?: string }): LineRenderMode {
  const hasText = !!(line.text?.trim())
  const detail = line.detail?.trim() ?? ''
  const detailHasPersian = detail.length > 0 && PERSIAN_RE.test(detail)
  const detailIsEnglish = detail.length > 0 && !PERSIAN_RE.test(detail)

  // Any real text → always a bubble.
  if (hasText) return 'bubble'

  // No text, but Persian detail → treat as a real message, show as bubble.
  if (detailHasPersian) return 'bubble'

  // No text, English/tool detail → card C handles it in the status line;
  // don't show it twice as a bubble.
  if (detailIsEnglish) return 'hidden'

  // No content at all.
  if (PILL_STATES.has(line.state ?? '')) return 'pill'

  // Everything else (idle, undefined state, etc.) → no visible output.
  return 'hidden'
}

/**
 * Returns the primary body text for a bubble line.
 * If `line.text` exists, that is the body. Otherwise the Persian `detail`
 * (which renderableLine already confirmed is present) is used.
 */
export function bubbleBodyText(line: { text?: string; detail?: string }): string {
  return line.text?.trim() || line.detail?.trim() || ''
}

/**
 * Returns the secondary (detail) text to show below the body, or null.
 * Only shown when both `text` and `detail` are present — avoids repeating
 * the same string when detail is the body fallback.
 *
 * Truncated to MAX_DETAIL_LENGTH chars; full text goes in `title`.
 */
const MAX_DETAIL_LENGTH = 80

export interface SecondaryDetail {
  display: string
  full: string
}

export function secondaryDetail(line: { text?: string; detail?: string }): SecondaryDetail | null {
  const text = line.text?.trim() ?? ''
  const detail = line.detail?.trim() ?? ''
  if (!text || !detail) return null
  const display = detail.length > MAX_DETAIL_LENGTH
    ? `${detail.slice(0, MAX_DETAIL_LENGTH)}…`
    : detail
  return { display, full: detail }
}

// ─── UI strings ──────────────────────────────────────────────────────────────
// Not in strings.ts — that file is owned by card I.

export const timelineLineStrings = {
  stoppedLabel: 'متوقف شد',
  failedLabel: 'با خطا متوقف شد',
} as const
