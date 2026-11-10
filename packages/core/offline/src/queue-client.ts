// Card 27 (BRB-M3) — generic IndexedDB-backed offline queue client, lifted out of a consuming
// app's own `lib/offline/queue-client.ts` (card 16, BRB-M1) and parameterized on
// `ResolvedOfflineQueueConfig` instead of a hardcoded db/store name. Page-side reader+writer over
// whatever IndexedDB database a consuming app's own service worker also writes to — no React, no
// component.
//
// Mirrors a service worker's own `openDb()`/`enqueue()` shape (`{ url, method, headers, bodyBlob,
// createdAt }`) — a classic worker cannot `import` this package, so an app's own worker keeps a
// literal, hand-synced copy of the db name, version and store names it shares with this module.
import type { ResolvedOfflineQueueConfig } from './config'
import type { QueueCounts } from './types'

const POLL_INTERVAL_MS = 3000

export interface QueueClient {
  pendingCount(): Promise<number>
  failedCount(): Promise<number>
  subscribe(cb: (counts: QueueCounts) => void): () => void
  enqueueRaw(url: string, init: RequestInit): Promise<void>
  flushNow(): Promise<void>
}

export function createQueueClient(config: ResolvedOfflineQueueConfig): QueueClient {
  const { dbName, dbVersion, storeQueue, storeFailed } = config

  /** The page can load before the worker has ever run (first visit, or a worker update still
   * installing), so this defines the same stores on upgrade rather than assuming they already
   * exist. Keep this in sync with the app's own worker copy by hand, same as the config values
   * it's built from. */
  function openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, dbVersion)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(storeQueue)) {
          db.createObjectStore(storeQueue, { keyPath: 'id', autoIncrement: true })
        }
        if (!db.objectStoreNames.contains(storeFailed)) {
          db.createObjectStore(storeFailed, { keyPath: 'id', autoIncrement: true })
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
  function pendingCount(): Promise<number> {
    return countStore(storeQueue)
  }

  /** Number of entries the server rejected with a non-retryable 4xx and that will not be
   * retried automatically — these need a human to look at them. */
  function failedCount(): Promise<number> {
    return countStore(storeFailed)
  }

  async function readCounts(): Promise<QueueCounts> {
    const [pending, failed] = await Promise.all([pendingCount(), failedCount()])
    return { pending, failed }
  }

  /** Calls `cb` with the current counts immediately, then again whenever they might have
   * changed: on a poll tick while the tab is visible (no point polling a backgrounded tab), and
   * on the `online`/`offline` events (a drain only ever starts on `online`, but `offline` is
   * still worth a refresh since it is usually the moment an entry was just queued). Returns an
   * unsubscribe function that clears the interval and removes both listeners. */
  function subscribe(cb: (counts: QueueCounts) => void): () => void {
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

  /** Writes a submission directly into the queue store a service worker drains — same shape as
   * a worker's own `enqueue()` (`{ url, method, headers, bodyBlob, createdAt }`), built off a
   * real `Request` so JSON and `multipart/form-data` bodies both become a correct `Blob` the
   * same way a worker's `request.clone().blob()` does (the browser fills in the multipart
   * boundary on `Request`'s own `headers`, which is why this reads them back off `request`, not
   * `init`). Whatever drains this entry later — `activate`, a `FLUSH` message, or a future
   * `online` once a worker controls the page — treats it exactly like one the worker enqueued
   * itself.
   *
   * String/Blob/ArrayBuffer bodies skip `request.clone().blob()` with a direct `new Blob([...])`
   * call. `request.clone().blob()` can stall indefinitely in certain Chromium execution contexts
   * (observed: TanStack Query `mutationFn` running from a React form submit while offline, with
   * Turbopack dev bundler and a SW active — the body never resolves). For the common case of a
   * JSON `fetch` body those types cover everything; exotic types (`FormData`, `ReadableStream`)
   * still fall back to the original path which preserves multipart boundary headers. */
  async function enqueueRaw(url: string, init: RequestInit): Promise<void> {
    const request = new Request(url, init)
    let bodyBlob: Blob
    if (typeof init.body === 'string') {
      bodyBlob = new Blob([init.body])
    } else if (init.body instanceof Blob) {
      bodyBlob = init.body
    } else if (init.body instanceof ArrayBuffer || ArrayBuffer.isView(init.body)) {
      bodyBlob = new Blob([init.body])
    } else {
      bodyBlob = await request.clone().blob()
    }
    const headers: Record<string, string> = {}
    for (const [key, value] of request.headers.entries()) {
      // Same reason a service worker skips it: `fetch()` recomputes `content-length` from
      // `bodyBlob` on replay, so storing the original risks a mismatched, forbidden-to-override
      // header.
      if (key.toLowerCase() === 'content-length') continue
      headers[key] = value
    }
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeQueue, 'readwrite')
      tx.objectStore(storeQueue).add({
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

  /** Asks the active service worker to drain the queue now. Fire-and-forget by design — a
   * worker that only answers `FLUSH` with a later `fetch` replay, not a reply message, so
   * callers should re-render off `subscribe()`'s next tick rather than await a result here.
   * Resolves immediately (a no-op) if no worker controls this page yet. */
  function flushNow(): Promise<void> {
    const controller = navigator.serviceWorker?.controller
    if (!controller) return Promise.resolve()
    controller.postMessage({ type: 'FLUSH' })
    return Promise.resolve()
  }

  return { pendingCount, failedCount, subscribe, enqueueRaw, flushNow }
}
