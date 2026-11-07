// SMO-M36/G — which transcript messages are «new» (animate on arrival).
//
// Pure, no React: `session-chat.tsx` keeps one tracker per open session in a
// ref and feeds it every transcript response. A message is fresh only when
//  1) the tracker is armed — the first successful load (the history) has
//     been seen; that load itself is never fresh;
//  2) the response is live (`live: false` for «پیام‌های قبلی», whose
//     messages are history even though their keys are new); and
//  3) it is not older than the newest message already known — a wider poll
//     tail that surfaces an old message must not animate it in the middle of
//     the thread. Compared on the transcript's own timestamps, so client/server
//     clock skew does not matter.
// Relative ordering only (ISO-8601 string compare), same as the thread sort.
import { transcriptMessageKey } from './working-status'

interface TrackedMessage {
  type: 'user' | 'assistant'
  timestamp: string
  text: string
  at?: string
  uuid?: string
}

export interface TranscriptTracker {
  armed: boolean
  known: Set<string>
  newestAt: string | null
}

export function newTranscriptTracker(): TranscriptTracker {
  return { armed: false, known: new Set(), newestAt: null }
}

/** Same timestamp the thread sorts by (`session-chat.tsx` `mergedItems`). */
export function transcriptSortAt(m: { at?: string; timestamp: string }): string {
  if (m.at) return m.at
  return m.timestamp.length >= 16 ? m.timestamp + ':00.000Z' : m.timestamp
}

/**
 * Record `incoming` in the tracker and return the keys of the fresh ones.
 * Mutates the tracker (it lives in a ref; never call this during render).
 */
export function trackTranscript(
  tracker: TranscriptTracker,
  incoming: readonly TrackedMessage[],
  live: boolean,
): string[] {
  const wasArmed = tracker.armed
  const newestBefore = tracker.newestAt
  const fresh: string[] = []
  for (const m of incoming) {
    const key = transcriptMessageKey(m)
    if (tracker.known.has(key)) continue
    tracker.known.add(key)
    const at = transcriptSortAt(m)
    if (live && wasArmed && (newestBefore === null || at >= newestBefore)) fresh.push(key)
    if (tracker.newestAt === null || at > tracker.newestAt) tracker.newestAt = at
  }
  tracker.armed = true
  return fresh
}
