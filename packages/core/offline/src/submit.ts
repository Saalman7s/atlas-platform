// Card 27 (BRB-M3) — generic submit path lifted out of a consuming app's own
// `lib/offline/submit.ts` (card 21, BRB-M1). The error message shown on a genuine (non-queued)
// failure is configurable
// (rule 13, docs/core/AGENT_TEMPLATE.md) — core stays English-only, an app's own Persian toast
// copy is passed in via `OfflineQueueConfig.messages.submitFailed`.
import type { OfflineQueueMessages, QueueableResult } from './types'

/** `fetch()` rejects with a plain `TypeError` on a network failure in every browser this
 * targets — never on an HTTP status, which resolves instead. Anything else (a thrown
 * `SyntaxError` from a malformed response, for instance) is a real bug and must not be silently
 * swallowed as "queued". */
function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError
}

export function createSubmit(
  messages: Required<OfflineQueueMessages>,
  enqueueRaw: (url: string, init: RequestInit) => Promise<void>
) {
  /**
   * `fetch`es `url`/`init` and tells the caller whether the submission is **queued** (never
   * reached the server; will be retried automatically by whatever drains the queue — show a
   * "queued" state, not an error) or genuinely **failed** (a real 4xx/5xx the user must fix or
   * retry by hand).
   *
   * Two queued paths:
   * - The common one: the page is controlled by a service worker, the request reaches its
   *   `fetch` handler, the real network attempt inside it fails, and it replies with a synthetic
   *   `202 { queued: true }` — handled below by reading that shape off the response.
   * - The gap a service worker cannot cover itself: `navigator.onLine === false` (or a `fetch()`
   *   that rejects with a network `TypeError` even while `onLine` is stale-`true`) and no worker
   *   is controlling this page yet, so the request never reached the worker at all. `enqueueRaw`
   *   writes it into the same store the worker drains, so it is not lost either way.
   *
   * Caller requirement (found the hard way, card 33, BRB-M3): any TanStack Query `useMutation`
   * whose `mutationFn` calls this needs `networkMode: 'always'`. The default, `'online'`, pauses
   * a mutation — never calls `mutationFn` — while `navigator.onLine` is false, which starves
   * this exact offline branch of the one call it exists to handle; the mutation sits forever in
   * `isPending` instead of queuing. This function's own `navigator.onLine` check is what the
   * mutation needs React Query to get out of the way for, not a second layer of the same gating.
   */
  return async function submitQueueable<T>(url: string, init: RequestInit): Promise<QueueableResult<T>> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      await enqueueRaw(url, init)
      return { queued: true }
    }

    let res: Response
    try {
      res = await fetch(url, init)
    } catch (error) {
      if (!isNetworkError(error)) throw error
      await enqueueRaw(url, init)
      return { queued: true }
    }

    const json = (await res.json().catch(() => ({}))) as { queued?: boolean; error?: string; data?: T }

    if (res.status === 202 && json.queued === true) {
      return { queued: true }
    }
    if (!res.ok) {
      throw new Error(json.error ?? messages.submitFailed)
    }
    return { queued: false, data: json.data }
  }
}
