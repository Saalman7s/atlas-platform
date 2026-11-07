/**
 * Pure helpers for the "پیام‌های قبلی" (load older messages) feature
 * in session-chat (SMO-M35/J, row ۴ of FILTERS-SMO-M34.md).
 *
 * No React, no imports — testable in isolation.
 */

/** The initial tail and the maximum tail the UI will ever request. */
export const OLDER_HISTORY_INITIAL_TAIL = 20
export const OLDER_HISTORY_MAX_TAIL = 200
/** How many extra messages each "قبلی‌ها" click loads. */
export const OLDER_HISTORY_STEP = 40

/**
 * Returns the next `olderTail` value after the user clicks "پیام‌های قبلی".
 * Clamps at `OLDER_HISTORY_MAX_TAIL` so a single click never issues
 * multiple requests (card's 🔴 rate-limit note).
 */
export function nextOlderTail(current: number): number {
  return Math.min(OLDER_HISTORY_MAX_TAIL, current + OLDER_HISTORY_STEP)
}

/**
 * Returns `true` when there might be even older messages the user can load.
 *
 * Logic:
 * - If `olderTail >= OLDER_HISTORY_MAX_TAIL` we have already hit the
 *   server-side ceiling — no point asking for more.
 * - If the last fetch returned fewer messages than `olderTail` requested,
 *   the server ran out of history — this is the "ابتدای گفتگو" case.
 *   `returnedCount` is the number of messages the last response contained;
 *   `requestedTail` is the tail value that produced it.
 *
 * Both checks are needed: the server may return exactly `tail` messages on
 * the final fetch (the history just happens to be a multiple of the step),
 * in which case `olderTail < MAX` will correctly let the user click once more
 * before showing "ابتدا", while the count check catches the common case.
 */
export function hasMoreOlder(
  olderTail: number,
  requestedTail: number,
  returnedCount: number,
): boolean {
  if (olderTail >= OLDER_HISTORY_MAX_TAIL) return false
  // If the last fetch returned fewer messages than it asked for, we have
  // reached the beginning of the transcript.
  if (returnedCount < requestedTail) return false
  return true
}

/** Persian strings owned by this card (card I owns strings.ts). */
export const olderHistoryStrings = {
  /** Button label — "پیام‌های قبلی" */
  loadOlderButton: 'پیام‌های قبلی',
  /** Shown at the top once no more history remains. */
  beginningOfConversation: 'ابتدای گفتگو',
  /** Error label shown below the button on network failure. */
  loadOlderError: 'بارگذاری پیام‌های قدیمی‌تر ناموفق بود',
}
