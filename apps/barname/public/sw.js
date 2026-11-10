// Card 16 (BRB-M1, docs/barbari-demo/tasks/demo-1/cards/16.md) — offline queue service worker.
// Card 21 added `/api/discrepancies` to QUEUED_ROUTES below — see ../lib/offline/constants.ts
// for the idempotency caveat that route alone carries (no unique anchor, unlike the other two).
// Idempotency anchors (packages/core/database/prisma/barname/schema.prisma):
//   - Waybill.clientUuid String @unique   (line 146) — claimed by card 7's `claimClientUuid`
//   - Delivery.waybillId String @unique   (line 181) — upserted by card 9, `update: {}`
//
// Plain classic worker (no `import`, no bundler, no `@atlas/*`) — see ../lib/offline/constants.ts
// for why. DB_NAME/DB_VERSION/STORE_QUEUE/STORE_FAILED/QUEUED_ROUTES below are a literal copy of
// that file; keep the two in sync by hand.
//
// Replay header contract (manager addition, card 16): every request drained off the queue below
// carries `x-barname-offline: 1` and `x-barname-queued-at: <ms>` so a later reader (card 17+) can
// tell a queued replay from a live submit. Full contract: ../lib/offline/constants.ts header.

const DB_NAME = 'barname-offline'
const DB_VERSION = 1
const STORE_QUEUE = 'queue'
const STORE_FAILED = 'failed'
const QUEUED_ROUTES = ['/api/waybills', '/api/deliveries', '/api/discrepancies']
const OFFLINE_REPLAY_HEADER = 'x-barname-offline'
const OFFLINE_QUEUED_AT_HEADER = 'x-barname-queued-at'

const OFFLINE_NAVIGATION_HTML =
  '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">' +
  '<title>اتصال نیست</title></head><body style="font-family:sans-serif;padding:2rem;text-align:center">' +
  '<h1>اتصال نیست</h1><p>ثبت‌های شما در صف محلی ذخیره شده است و پس از وصل‌شدن ارسال می‌شود.</p>' +
  '</body></html>'

// A single in-flight flag so two triggers firing close together (e.g. `online` right after
// `message: FLUSH`) never run two drains at once and double-send the same entry.
let draining = false

// ---- IndexedDB helpers -----------------------------------------------------------------------

function openDb() {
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

function reqToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function headersToObject(headers) {
  const obj = {}
  for (const [key, value] of headers.entries()) {
    // `content-length` is recomputed by `fetch()` from the replayed `bodyBlob` anyway, and
    // storing the original value risks a mismatched, forbidden-to-override header on replay.
    if (key.toLowerCase() === 'content-length') continue
    obj[key] = value
  }
  return obj
}

async function enqueue(entry) {
  const db = await openDb()
  const tx = db.transaction(STORE_QUEUE, 'readwrite')
  const result = reqToPromise(tx.objectStore(STORE_QUEUE).add(entry))
  return result
}

async function getAllQueued() {
  const db = await openDb()
  const tx = db.transaction(STORE_QUEUE, 'readonly')
  // `getAll()` on an autoIncrement keyPath store returns rows in ascending key order — FIFO.
  return reqToPromise(tx.objectStore(STORE_QUEUE).getAll())
}

async function deleteQueued(id) {
  const db = await openDb()
  const tx = db.transaction(STORE_QUEUE, 'readwrite')
  tx.objectStore(STORE_QUEUE).delete(id)
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function moveToFailed(entry, status, responseText) {
  const { id: queueId, ...rest } = entry
  const db = await openDb()
  const tx = db.transaction([STORE_QUEUE, STORE_FAILED], 'readwrite')
  tx.objectStore(STORE_QUEUE).delete(queueId)
  tx.objectStore(STORE_FAILED).add({ ...rest, queueId, status, responseText, movedAt: Date.now() })
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

// ---- Queued POST handling --------------------------------------------------------------------

async function handleQueuedPost(request) {
  // Snapshot the body as a blob *before* the real network attempt below, from a clone — so JSON
  // and `multipart/form-data` (card 9's signature + photo) both survive untouched if this attempt
  // fails. The original `request` is still unread at this point and is what we actually send.
  const bodyBlob = await request.clone().blob()
  const headers = headersToObject(request.headers)

  try {
    // Network-first: a real, non-queued attempt. Any *HTTP* response (2xx..5xx) is a reply from
    // the server, not a network failure, and goes straight back to the page untouched.
    return await fetch(request)
  } catch (networkError) {
    // Only a genuine network failure (fetch rejects) is queued — never an HTTP status.
    const entry = { url: request.url, method: request.method, headers, bodyBlob, createdAt: Date.now() }
    await enqueue(entry)
    return new Response(JSON.stringify({ queued: true }), {
      status: 202,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

async function drainQueue() {
  if (draining) return
  draining = true
  try {
    const entries = await getAllQueued()
    for (const entry of entries) {
      const headers = new Headers(entry.headers)
      headers.set(OFFLINE_REPLAY_HEADER, '1')
      headers.set(OFFLINE_QUEUED_AT_HEADER, String(entry.createdAt))

      let response
      try {
        response = await fetch(entry.url, { method: entry.method, headers, body: entry.bodyBlob })
      } catch (networkError) {
        // 🔴 بی گم‌شدن: still offline — stop here, keep this and every later entry queued in
        // order, do not skip ahead and do not drop anything.
        break
      }

      if (response.ok || response.status === 409) {
        // 🔴 بی تکرار: a replay the server recognizes (`clientUuid`/`waybillId` already there,
        // 409) is a success, not a retry — delete it, never resend it.
        await deleteQueued(entry.id)
      } else if (response.status >= 500) {
        // Server trouble, not this entry's fault — keep it queued, try again on the next drain.
        continue
      } else {
        // Any other 4xx: this entry can never succeed as-is. Keep the record (never delete
        // silently) but stop retrying it automatically.
        const responseText = await response.text().catch(() => '')
        await moveToFailed(entry, response.status, responseText)
      }
    }
  } finally {
    draining = false
  }
}

// ---- Service worker lifecycle ------------------------------------------------------------------

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim().then(() => drainQueue()))
})

// Card 21 root-cause note: `ServiceWorkerGlobalScope` does not actually dispatch `online`/
// `offline` (those are `Window`-only per spec) — this listener is believed dead in every browser
// this app targets, so it was never the thing draining the queue on reconnect. Kept harmless in
// case a future engine does fire it; the real, verified trigger is the page's own `online`
// event, wired in `app/dashboard/_components/offline/offline-indicator.tsx` to call `flushNow()`
// (`message: 'FLUSH'` below), plus `activate` and the manual «ارسال الان» button.
self.addEventListener('online', () => {
  drainQueue()
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'FLUSH') {
    event.waitUntil(drainQueue())
  }
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)

  if (request.method === 'POST' && QUEUED_ROUTES.includes(url.pathname)) {
    event.respondWith(handleQueuedPost(request))
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(
        () => new Response(OFFLINE_NAVIGATION_HTML, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      )
    )
    return
  }

  // Everything else — every API GET included — passes through untouched. This worker never
  // opens the Cache Storage API and never stores a response in it: a stale waybill list in a
  // live demo is worse than a spinner, so nothing is ever precached or served from a cache.
})
