import crypto from 'crypto'
import { db } from '@/lib/db'
import { pushEndpointHost, sendWebPush } from '@/lib/web-push'

// Delays between retries: 10s, 1m, 5m, 30m, 2h.
const RETRY_DELAYS_MS = [10_000, 60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000]

type Job = {
  id: string
  endpoint: string
  p256dh: string
  auth: string
  title: string
  body: string
  url: string | null
  attempts: number
  maxAttempts: number
}

async function processJob(job: Job) {
  // Claim with a fresh token, then re-read by that token to prove ownership.
  const token = crypto.randomUUID()
  const claimed = await db.pushJob.updateMany({
    where: { id: job.id, status: 'pending' },
    data: { status: 'processing', lockToken: token, lockedAt: new Date() },
  })
  if (claimed.count === 0) return

  const locked = await db.pushJob.findFirst({
    where: { id: job.id, lockToken: token, status: 'processing' },
    select: { endpoint: true, p256dh: true, auth: true, title: true, body: true, url: true, attempts: true, maxAttempts: true },
  })
  if (!locked) return

  const guard = { id: job.id, lockToken: token }
  const host = pushEndpointHost(locked.endpoint)
  const result = await sendWebPush(
    { endpoint: locked.endpoint, p256dh: locked.p256dh, auth: locked.auth },
    { title: locked.title, body: locked.body, url: locked.url ?? undefined },
  )

  if (result.ok) {
    const updated = await db.pushJob.updateMany({
      where: guard,
      data: { status: 'sent', lockedAt: null, lockToken: null, lastError: null },
    })
    if (updated.count > 0) console.log('[push] job sent', { host })
    return
  }

  if (result.gone) {
    await db.pushSubscription.deleteMany({ where: { endpoint: locked.endpoint } }).catch(() => {})
    const updated = await db.pushJob.updateMany({
      where: guard,
      data: {
        status: 'failed',
        attempts: locked.attempts + 1,
        lockedAt: null,
        lockToken: null,
        lastError: `gone ${result.status}`,
      },
    })
    if (updated.count > 0) console.warn('[push] job failed: subscription gone', { host, status: result.status })
    return
  }

  const attempts = locked.attempts + 1
  const exhausted = attempts >= locked.maxAttempts
  const delay = RETRY_DELAYS_MS[Math.min(attempts - 1, RETRY_DELAYS_MS.length - 1)]

  const updated = await db.pushJob.updateMany({
    where: guard,
    data: {
      status: exhausted ? 'failed' : 'pending',
      attempts,
      nextAttemptAt: new Date(Date.now() + delay),
      lockedAt: null,
      lockToken: null,
      lastError: (result.error || `status ${result.status}`).slice(0, 200),
    },
  })

  if (updated.count > 0) {
    console.error('[push] job retry', {
      host,
      status: result.status,
      attempts,
      exhausted,
      error: result.error,
    })
  }
}

let lastCleanupAt = 0

async function drain() {
  // Release jobs whose worker died, but only after the lock expires.
  await db.pushJob.updateMany({
    where: { status: 'processing', lockedAt: { lt: new Date(Date.now() - 2 * 60_000) } },
    data: { status: 'pending', lockedAt: null, lockToken: null },
  })

  const jobs = await db.pushJob.findMany({
    where: { status: 'pending', nextAttemptAt: { lte: new Date() } },
    orderBy: { nextAttemptAt: 'asc' },
    take: 20,
    select: {
      id: true,
      endpoint: true,
      p256dh: true,
      auth: true,
      title: true,
      body: true,
      url: true,
      attempts: true,
      maxAttempts: true,
    },
  })

  for (const job of jobs) {
    await processJob(job)
  }

  if (Date.now() - lastCleanupAt > 60 * 60_000) {
    lastCleanupAt = Date.now()
    await db.pushJob
      .deleteMany({
        where: { status: { in: ['sent', 'failed'] }, updatedAt: { lt: new Date(Date.now() - 3 * 86400_000) } },
      })
      .catch(() => {})
  }

  return jobs.length
}

export function startPushWorker() {
  const holder = globalThis as { __roshdanehPushWorker?: boolean }
  if (holder.__roshdanehPushWorker) return
  holder.__roshdanehPushWorker = true

  console.log('[push] worker started')

  const tick = async () => {
    let processed = 0
    try {
      processed = await drain()
    } catch (error) {
      console.error('[push] worker error', error instanceof Error ? error.message : error)
    }
    setTimeout(tick, processed > 0 ? 1000 : 5000).unref?.()
  }

  void tick()
}
