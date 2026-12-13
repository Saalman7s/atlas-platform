import crypto from 'crypto'
import { db } from '@/bonyad/lib/db'
import { sendWebPush } from '@/lib/web-push'
import { eligiblePushRecipients } from '@/lib/governance/push-recipient'
import { allow, authorize, platformScope } from '@/lib/governance/policy'
import { isPushEnabled, isInQuietHours, nextQuietEnd } from './push-preferences'

import { RETRY_DELAYS_MS, retryDelayForAttempt } from './push-retry'
export { RETRY_DELAYS_MS, retryDelayForAttempt }

const retentionPermission = { action: 'manage', resource: 'attendance-retention' } as const
const retentionActor = { id: 'attendance-retention-worker', grants: allow(platformScope, [retentionPermission]) }

export async function processPushJob(id: string) {
  // Claim with a fresh token, then re-read by that token to prove ownership.
  const token = crypto.randomUUID()
  const claimed = await db.pushJob.updateMany({
    where: { id, status: 'pending' },
    data: { status: 'processing', lockToken: token, lockedAt: new Date() },
  })
  if (claimed.count === 0) return

  const locked = await db.pushJob.findFirst({
    where: { id, lockToken: token, status: 'processing' },
    select: { endpoint: true, p256dh: true, auth: true, title: true, body: true, url: true, attempts: true, maxAttempts: true, userId: true, clubId: true, authorization: true },
  })
  if (!locked) return

  const guard = { id, lockToken: token }

  // Honor user push preferences (enabled flag + quiet hours).
  try {
    const pref = await db.pushUserPreference.findUnique({ where: { userId: locked.userId }, select: { enabled: true, quietStart: true, quietEnd: true } })
    const prefs = pref ? { enabled: pref.enabled, quietStart: pref.quietStart ?? undefined, quietEnd: pref.quietEnd ?? undefined } : undefined
    if (!isPushEnabled(prefs)) {
      await db.pushJob.updateMany({ where: guard, data: { status: 'failed', lockedAt: null, lockToken: null, lastError: 'disabled by user' } })
      return
    }
    if (isInQuietHours(prefs)) {
      const wake = nextQuietEnd(prefs)
      await db.pushJob.updateMany({ where: guard, data: { status: 'pending', lockedAt: null, lockToken: null, nextAttemptAt: wake } })
      return
    }
  } catch {}

  // Enforce per-user daily cap at send time (defense in depth).
  try {
    const capUser = Number(process.env.PUSH_DAILY_CAP_USER ?? 20)
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0)
    const sentToday = await db.pushJob.count({ where: { userId: locked.userId, createdAt: { gte: todayStart }, status: { in: ['sent', 'processing'] } } })
    if (sentToday >= capUser) {
      await db.pushJob.updateMany({ where: guard, data: { status: 'failed', lockedAt: null, lockToken: null, lastError: 'daily user cap reached' } })
      console.warn('[push] daily user cap reached', { userId: locked.userId })
      return
    }
  } catch {}

  try {
    const recipients = await eligiblePushRecipients([locked.userId], locked.authorization, locked.clubId)
    const subscription = recipients.length && await db.pushSubscription.findFirst({
      where: { userId: locked.userId, endpoint: locked.endpoint, p256dh: locked.p256dh, auth: locked.auth },
      select: { id: true },
    })
    if (!subscription) {
      await db.pushJob.updateMany({ where: guard, data: { status: 'failed', lockedAt: null, lockToken: null, lastError: 'recipient not authorized' } })
      return
    }
  } catch {
    const attempts = locked.attempts + 1
    await db.pushJob.updateMany({ where: guard, data: {
      status: attempts >= locked.maxAttempts ? 'failed' : 'pending', attempts, lockedAt: null, lockToken: null,
      nextAttemptAt: new Date(Date.now() + retryDelayForAttempt(attempts)), lastError: 'recipient authorization unavailable',
    } })
    return
  }

  const result = await sendWebPush(
    { endpoint: locked.endpoint, p256dh: locked.p256dh, auth: locked.auth },
    { title: locked.title, body: locked.body, url: locked.url ?? undefined },
  )

  if (result.ok) {
    const updated = await db.pushJob.updateMany({
      where: guard,
      data: { status: 'sent', lockedAt: null, lockToken: null, lastError: null },
    })
    if (updated.count > 0) console.log('[push] job sent')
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
    if (updated.count > 0) console.warn('[push] job failed: subscription gone', { status: result.status })
    return
  }

  const attempts = locked.attempts + 1
  const exhausted = attempts >= locked.maxAttempts
  const delay = retryDelayForAttempt(attempts)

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
  // Also recover processing jobs with no lock timestamp (stuck rows).
  await db.pushJob.updateMany({
    where: {
      status: 'processing',
      OR: [{ lockedAt: null }, { lockedAt: { lt: new Date(Date.now() - 2 * 60_000) } }],
    },
    data: { status: 'pending', lockedAt: null, lockToken: null },
  })

  const jobs = await db.pushJob.findMany({
    where: { status: 'pending', nextAttemptAt: { lte: new Date() } },
    orderBy: { nextAttemptAt: 'asc' },
    take: 20,
    select: { id: true },
  })

  for (const job of jobs) {
    try {
      await processPushJob(job.id)
    } catch (error) {
      console.error('[push] job processing failed', job.id, error instanceof Error ? error.message : error)
    }
  }

  if (Date.now() - lastCleanupAt > 60 * 60_000) {
    lastCleanupAt = Date.now()
    await db.pushJob
      .deleteMany({
        where: { status: { in: ['sent', 'failed'] }, updatedAt: { lt: new Date(Date.now() - 3 * 86400_000) } },
      })
      .catch(() => {})
    // Retention: soft-archive attendance sessions older than 180 days,
    // then hard-delete archived sessions older than 365 days.
    if (authorize(retentionActor, retentionPermission, platformScope).allowed) {
      const archiveCutoff = new Date(Date.now() - 180 * 86400_000)
      await db.growthClubAttendanceSession.updateMany({
        where: { sessionDate: { lt: archiveCutoff }, archivedAt: null },
        data: { archivedAt: new Date() },
      }).catch(() => {})
      const purgeCutoff = new Date(Date.now() - 365 * 86400_000)
      await db.growthClubAttendanceSession.deleteMany({
        where: { archivedAt: { not: null, lt: purgeCutoff } },
      }).catch(() => {})
    }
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
