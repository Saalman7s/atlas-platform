const CACHE_NAME = 'roshdaneh-v1'
const OFFLINE_QUEUE_DB = 'roshdaneh-offline'
const OFFLINE_STORE = 'attendance-queue'

// --- Push handling (existing) ---
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {
    data = { body: event.data ? event.data.text() : '' }
  }

  const title = data.title || 'رشدانه'
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      dir: 'rtl',
      lang: 'fa',
      tag: data.url || 'roshdaneh',
      data: { url: data.url || '/dashboard/notifications' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = event.notification.data?.url || '/dashboard/notifications'

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin)) {
          await client.focus()
          if ('navigate' in client) await client.navigate(target)
          return
        }
      }
      await self.clients.openWindow(target)
    })(),
  )
})

// --- Offline support ---
function openQueueDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(OFFLINE_QUEUE_DB, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(OFFLINE_STORE)) db.createObjectStore(OFFLINE_STORE, { keyPath: 'id', autoIncrement: true })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function enqueueAttendance(payload) {
  const db = await openQueueDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(OFFLINE_STORE, 'readwrite')
    const store = tx.objectStore(OFFLINE_STORE)
    const req = store.add({ payload, createdAt: Date.now() })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function drainQueue() {
  const db = await openQueueDb()
  const items = await new Promise((resolve, reject) => {
    const tx = db.transaction(OFFLINE_STORE, 'readonly')
    const store = tx.objectStore(OFFLINE_STORE)
    const req = store.getAll()
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  for (const item of items) {
    try {
      const res = await fetch('/api/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      })
      if (res.ok) {
        const tx = db.transaction(OFFLINE_STORE, 'readwrite')
        tx.objectStore(OFFLINE_STORE).delete(item.id)
      }
    } catch {}
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['/dashboard/roshdaneh/attendance', '/dashboard/roshdaneh/attendance/children'])).catch(() => {}),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)

  // Queue attendance submissions when offline
  if (req.method === 'POST' && url.pathname === '/api/attendance') {
    event.respondWith(
      (async () => {
        try {
          const res = await fetch(req.clone())
          return res
        } catch {
          const payload = await req.clone().json()
          await enqueueAttendance(payload)
          return new Response(JSON.stringify({ queued: true, offline: true }), { status: 202, headers: { 'Content-Type': 'application/json' } })
        }
      })(),
    )
    return
  }

  if (req.method !== 'GET') return

  // Network-first for API
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(req).catch(() => caches.match(req)))
    return
  }

  // Cache-first for navigation/static
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      const copy = res.clone()
      caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {})
      return res
    }).catch(() => caches.match('/dashboard/roshdaneh/attendance'))),
  )
})

self.addEventListener('sync', (event) => {
  if (event.tag === 'attendance-sync') event.waitUntil(drainQueue())
})

// Periodic drain attempt
self.addEventListener('message', (event) => {
  if (event.data === 'drain-attendance') drainQueue()
})
