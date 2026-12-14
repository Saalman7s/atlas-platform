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

  // Held claims count as reservations until their delivery is confirmed.
  try {
    const capUser = Number(process.env.PUSH_DAILY_CAP_USER ?? 20)
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const daily = await db.pushJob.groupBy({
      by: ['status'], _count: { _all: true },
      where: {
        userId: locked.userId,
        OR: [
          { status: 'sent', updatedAt: { gte: todayStart } },
          { status: 'processing', lockedAt: { gte: todayStart } },
        ],
      },
    })
    const sent = daily.find(({ status }) => status === 'sent')?._count._all ?? 0
    const processing = daily.find(({ status }) => status === 'processing')?._count._all ?? 0
    if (sent >= capUser) {
      await db.pushJob.updateMany({ where: guard, data: { status: 'failed', lockedAt: null, lockToken: null, lastError: 'daily user cap reached' } })
      console.warn('[push] daily user cap reached', { userId: locked.userId })
      return
    }
    if (sent + processing > capUser) {
      await db.pushJob.updateMany({
        where: guard, data: { status: 'pending', lockedAt: null, lockToken: null, nextAttemptAt: new Date(Date.now() + 5000) },
      })
      return
    }
  } catch {}

  let subscriptionId: string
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
    subscriptionId = subscription.id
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
    if (updated.count > 0) {
      await db.pushSubscription.deleteMany({
        where: { id: subscriptionId, userId: locked.userId, endpoint: locked.endpoint, p256dh: locked.p256dh, auth: locked.auth },
      }).catch(() => {})
      console.warn('[push] job failed: subscription gone', { status: result.status })
    }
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

export async function drainPushQueue() {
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
    // Keep attendance history and archive sessions outside the active window.
    if (authorize(retentionActor, retentionPermission, platformScope).allowed) {
      const archiveCutoff = new Date(Date.now() - 180 * 86400_000)
      await db.growthClubAttendanceSession.updateMany({
        where: { sessionDate: { lt: archiveCutoff }, archivedAt: null },
        data: { archivedAt: new Date() },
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
      processed = await drainPushQueue()
    } catch (error) {
      console.error('[push] worker error', error instanceof Error ? error.message : error)
    }
    setTimeout(tick, processed > 0 ? 1000 : 5000).unref?.()
  }

  void tick()
}
