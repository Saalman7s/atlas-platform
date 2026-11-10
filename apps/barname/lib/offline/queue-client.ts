// Card 16 (BRB-M1, docs/barbari-demo/tasks/demo-1/cards/16.md) — page-side reader over the same
// `barname-offline` IndexedDB database `public/sw.js` writes to. No React, no component — card
// 17 is the only consumer (the registration + the queue indicator).
//
// Idempotency anchors (packages/core/database/prisma/barname/schema.prisma):
//   - Waybill.clientUuid String @unique   (line 146)
//   - Delivery.waybillId String @unique   (line 181)
// Replay header contract (`x-barname-offline` / `x-barname-queued-at`): see ./constants.ts.
//
// Card 21 added `enqueueRaw` — a page-side writer into the same `queue` store, for the one gap
// `sw.js` cannot cover on its own: between page load and the worker's `clients.claim()` taking
// control, a page `fetch()` goes straight to the network and the worker's `fetch` handler never
// sees it. `./submit.ts` is the only caller. See `./submit.ts` for the paths that use it.

import { DB_NAME, DB_VERSION, STORE_FAILED, STORE_QUEUE } from './constants'

/** Mirrors `sw.js`'s `openDb()` — the page can load before the worker has ever run (first visit,
 * or a worker update still installing), so it defines the same stores on upgrade rather than
 * assuming they already exist. Keep this in sync with `public/sw.js`'s copy by hand, same as the
 * constants it reads from. */
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: 'id', autoIncrement: true })
      }
      if (!db.objectStoreNames.contains(STORE_FAILED)) {
        db.createObjectStore(STORE_FAILED, { keyPath: 'id', autoIncrement: true })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function countStore(storeName: string): Promise<number> {
  return openDb().then(
    (db) =>
      new Promise<number>((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly')
        const request = tx.objectStore(storeName).count()
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
  )
}

/** Number of entries waiting to be sent. */
export function pendingCount(): Promise<number> {
  return countStore(STORE_QUEUE)
}

/** Number of entries the server rejected with a non-retryable 4xx and that will not be retried
 * automatically — these need a human to look at them. */
export function failedCount(): Promise<number> {
  return countStore(STORE_FAILED)
}

export interface QueueCounts {
  pending: number
  failed: number
}

async function readCounts(): Promise<QueueCounts> {
  const [pending, failed] = await Promise.all([pendingCount(), failedCount()])
  return { pending, failed }
}

const POLL_INTERVAL_MS = 3000

/** Calls `cb` with the current counts immediately, then again whenever they might have changed:
 * on a poll tick while the tab is visible (no point polling a backgrounded tab), and on the
 * `online`/`offline` events (a drain only ever starts on `online`, but `offline` is still worth a
 * refresh since it is usually the moment an entry was just queued). Returns an unsubscribe
 * function that clears the interval and removes both listeners. */
export function subscribe(cb: (counts: QueueCounts) => void): () => void {
  let cancelled = false
  const tick = () => {
    if (cancelled) return
    readCounts()
      .then((counts) => {
        if (!cancelled) cb(counts)
      })
      .catch(() => {
        // IndexedDB can reject transiently (e.g. mid-upgrade); the next tick retries.
      })
  }

  tick()

  let intervalId: ReturnType<typeof setInterval> | null = null
  const startPolling = () => {
    if (intervalId !== null) return
    intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') tick()
    }, POLL_INTERVAL_MS)
  }
  const stopPolling = () => {
    if (intervalId === null) return
    clearInterval(intervalId)
    intervalId = null
  }

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      tick()
      startPolling()
    } else {
      stopPolling()
    }
  }

  startPolling()
  window.addEventListener('online', tick)
  window.addEventListener('offline', tick)
  document.addEventListener('visibilitychange', onVisibilityChange)

  return () => {
    cancelled = true
    stopPolling()
    window.removeEventListener('online', tick)
    window.removeEventListener('offline', tick)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  }
}

/** Writes a submission directly into the `queue` store `sw.js` drains — same shape as the
 * worker's own `enqueue()` (`{ url, method, headers, bodyBlob, createdAt }`), built off a real
 * `Request` so JSON and `multipart/form-data` bodies both become a correct `Blob` the same way
 * `sw.js`'s `request.clone().blob()` does (the browser fills in the multipart boundary on
 * `Request`'s own `headers`, which is why this reads them back off `request`, not `init`).
 * Whatever drains this entry later — `activate`, `message: FLUSH`, or a future `online` once a
 * worker controls the page — treats it exactly like one `sw.js` enqueued itself. */
export async function enqueueRaw(url: string, init: RequestInit): Promise<void> {
  const request = new Request(url, init)
  const bodyBlob = await request.clone().blob()
  const headers: Record<string, string> = {}
  for (const [key, value] of request.headers.entries()) {
    // Same reason `sw.js` skips it: `fetch()` recomputes `content-length` from `bodyBlob` on
    // replay, so storing the original risks a mismatched, forbidden-to-override header.
    if (key.toLowerCase() === 'content-length') continue
    headers[key] = value
  }
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite')
    tx.objectStore(STORE_QUEUE).add({
      url: request.url,
      method: request.method,
      headers,
      bodyBlob,
      createdAt: Date.now(),
    })
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

/** Asks the active service worker to drain the queue now. Fire-and-forget by design — `sw.js`
 * sends no reply to a `FLUSH` message, so callers should re-render off `subscribe()`'s next tick
 * rather than await a result here. Resolves immediately (a no-op) if no worker controls this
 * page yet. */
export function flushNow(): Promise<void> {
  const controller = navigator.serviceWorker?.controller
  if (!controller) return Promise.resolve()
  controller.postMessage({ type: 'FLUSH' })
  return Promise.resolve()
}
