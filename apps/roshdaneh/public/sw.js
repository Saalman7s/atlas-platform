const CACHE = 'roshdaneh-v2'
const QDB = 'roshdaneh-offline'
const QSTORE = 'attendance'

// ---------- Push ----------
self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { body: event.data ? event.data.text() : '' } }
  event.waitUntil(self.registration.showNotification(data.title || 'رشدانه', {
    body: data.body || '', dir: 'rtl', lang: 'fa', tag: data.url || 'roshdaneh',
    data: { url: data.url || '/dashboard/notifications' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = event.notification.data?.url || '/dashboard/notifications'
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of wins) if (c.url.startsWith(self.location.origin)) { await c.focus(); if ('navigate' in c) await c.navigate(target); return }
    await self.clients.openWindow(target)
  })())
})

// ---------- Offline attendance queue ----------
function openDb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(QDB, 1)
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(QSTORE)) r.result.createObjectStore(QSTORE, { keyPath: 'id', autoIncrement: true }) }
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}
async function enqueue(method, url, payload) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(QSTORE, 'readwrite')
    const r = tx.objectStore(QSTORE).add({ method, url, payload, createdAt: Date.now() })
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}
async function drain() {
  const db = await openDb()
  const items = await new Promise((resolve, reject) => {
    const tx = db.transaction(QSTORE, 'readonly')
    const r = tx.objectStore(QSTORE).getAll()
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
  for (const item of items) {
    const method = item.method || 'POST'
    const url = item.url || '/api/attendance'
    try {
      let res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item.payload) })
      if (res.ok) {
        const tx = db.transaction(QSTORE, 'readwrite')
        tx.objectStore(QSTORE).delete(item.id)
        continue
      }
      if (res.status === 409 && method === 'PATCH') {
        const conflict = await res.json().catch(() => ({}))
        const server = conflict.serverSession
        if (server && server.records) {
          // Merge offline records onto server records (offline wins per membership).
          const byMember = new Map(server.records.map((r) => [r.membershipId, r]))
          for (const r of (item.payload.records || [])) {
            const prev = byMember.get(r.membershipId) || {}
            byMember.set(r.membershipId, { ...prev, ...r })
          }
          const merged = {
            ...item.payload,
            version: server.version,
            records: Array.from(byMember.values()).map((r) => ({
              membershipId: r.membershipId,
              status: r.status,
              lateMinutes: r.lateMinutes ?? null,
              arrivalTime: r.arrivalTime ?? null,
              note: r.note ?? null,
            })),
          }
          res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(merged) })
          if (res.ok) {
            const tx = db.transaction(QSTORE, 'readwrite')
            tx.objectStore(QSTORE).delete(item.id)
            continue
          }
        }
      }
      // Unresolved conflict or other error: notify clients and drop.
      const conflict = await res.json().catch(() => ({}))
      const tx = db.transaction(QSTORE, 'readwrite')
      tx.objectStore(QSTORE).delete(item.id)
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      for (const c of clients) c.postMessage({ type: 'attendance-conflict', conflict })
    } catch {}
  }
}

// ---------- Lifecycle ----------
self.addEventListener('install', (e) => { self.skipWaiting() })
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()) })

// ---------- Fetch ----------
self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method === 'POST' && url.pathname === '/api/attendance') {
    event.respondWith((async () => {
      try { return await fetch(req.clone()) } catch {
        const payload = await req.clone().json().catch(() => null)
        if (payload) await enqueue('POST', url.pathname, payload).catch(() => {})
        return new Response(JSON.stringify({ queued: true, offline: true }), { status: 202, headers: { 'Content-Type': 'application/json' } })
      }
    })())
    return
  }
  // Offline queue for session edits (PATCH).
  if (req.method === 'PATCH' && /^\/api\/attendance\/sessions\/.+$/.test(url.pathname)) {
    event.respondWith((async () => {
      try { return await fetch(req.clone()) } catch {
        const payload = await req.clone().json().catch(() => null)
        if (payload) await enqueue('PATCH', url.pathname, payload).catch(() => {})
        return new Response(JSON.stringify({ queued: true, offline: true }), { status: 202, headers: { 'Content-Type': 'application/json' } })
      }
    })())
    return
  }
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(fetch(req).catch(() => new Response('', { status: 503 })))
    return
  }
  // Cache-first for the attendance page only
  if (url.pathname === '/dashboard/roshdaneh/attendance') {
    event.respondWith(caches.match(req).then((c) => c || fetch(req).then((r) => {
      const copy = r.clone()
      caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {})
      return r
    })))
  }
})

self.addEventListener('sync', (e) => { if (e.tag === 'attendance-sync') e.waitUntil(drain()) })
self.addEventListener('message', (e) => { if (e.data === 'drain-attendance') drain() })
