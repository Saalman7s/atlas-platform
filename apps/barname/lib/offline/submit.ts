// Card 21 (BRB-M1, docs/barbari-demo/tasks/demo-1/cards/21.md) — the shared submit path for the
// three queueable forms (issue / delivery / discrepancy). Centralised here, once, instead of
// duplicated three times in `app/dashboard/issue/_components/waybill-form.tsx` and
// `app/dashboard/distribution/_components/{delivery-sheet,discrepancy-sheet}.tsx`.
//
// Root cause (card 21's evidence — button stuck, "no network request at all"): all three forms
// already called `fetch()` with an idempotency key where the schema supports one (`clientUuid`
// for waybills; `Delivery.waybillId @unique` for deliveries) — that was never the bug. The bug
// was downstream: `sw.js` (card 16) answers a queued submission with a synthetic HTTP 202 and
// `{ queued: true }`, and the old `onSuccess` handlers treated any 2xx (202 included) as the
// real thing — the issue form then crashed dereferencing `data.id` on a body that was never
// `{ data: Waybill }`, and the delivery/discrepancy forms showed "ثبت شد" for a row that was
// never written. There genuinely is one "no request at all" case, see `enqueueRaw` in
// `./queue-client.ts`'s header for it; this module covers it below.
import { enqueueRaw } from './queue-client'

export interface QueueableResult<T> {
  queued: boolean
  data?: T
}

/** `fetch()` rejects with a plain `TypeError` on a network failure in every browser this app
 * targets — never on an HTTP status, which resolves instead. Anything else (a thrown
 * `SyntaxError` from a malformed response, for instance) is a real bug and must not be silently
 * swallowed as "queued". */
function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError
}

/**
 * `fetch`es `url`/`init` and tells the caller whether the submission is **queued** (never
 * reached the server; will be retried automatically — show the "در صف ارسال" toast, not an
 * error) or genuinely **failed** (a real 4xx/5xx the user must fix or retry by hand).
 *
 * Two queued paths:
 * - The common one: the page is controlled by `sw.js`, the request reaches its `fetch` handler,
 *   the real network attempt inside it fails, and it replies with the synthetic `202
 *   { queued: true }` — handled below by reading that shape off the response.
 * - The gap `sw.js` cannot cover itself: `navigator.onLine === false` (or a `fetch()` that
 *   rejects with a network `TypeError` even while `onLine` is stale-`true`) and no worker is
 *   controlling this page yet, so the request never reached `sw.js` at all. `enqueueRaw` writes
 *   it into the same store `sw.js` drains, so it is not lost either way.
 */
export async function submitQueueable<T>(url: string, init: RequestInit): Promise<QueueableResult<T>> {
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
    throw new Error(json.error ?? 'ارسال ناموفق بود')
  }
  return { queued: false, data: json.data }
}
