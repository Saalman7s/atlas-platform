import crypto from 'crypto'
import { db } from '@/bonyad/lib/db'
import { hasVapidKeys, type PushMessage } from '@/lib/web-push'
import { startPushWorker } from '@/lib/push-queue'
import { eligiblePushRecipients, type PushAuthorization } from '@/lib/governance/push-recipient'

const DAY_MS = 24 * 60 * 60_000

import { numberFromEnv } from './push-config'
export { numberFromEnv }

const userDailyCap = () => numberFromEnv('PUSH_DAILY_CAP_USER', 20)
const clubDailyCap = () => numberFromEnv('PUSH_DAILY_CAP_CLUB', 200)

type ClubPushMessage = PushMessage & { clubId?: string; authorization?: PushAuthorization }

// Store one durable job per device. The worker sends it and retries failures.
// A daily cap limits how many push events one user or one club can receive.
export async function cleanupStalePushSubscriptions() {
  try {
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60_000)
    const res = await db.pushSubscription.deleteMany({ where: { lastUsedAt: { lt: cutoff } } })
    console.log('[push] cleaned stale subscriptions', res.count)
  } catch (e) {
    console.error('[push] cleanup failed', e instanceof Error ? e.message : e)
  }
}

export async function queuePushToUsers(userIds: string[], message: ClubPushMessage) {
  if (!hasVapidKeys() || userIds.length === 0) return

  try {
    const eligible = await eligiblePushRecipients(userIds, message.authorization, message.clubId)
    if (!eligible.length) return
    startPushWorker()

    const subscriptions = await db.pushSubscription.findMany({
      where: { userId: { in: eligible } },
      select: { userId: true, endpoint: true, p256dh: true, auth: true },
    })
    if (subscriptions.length === 0) return
    // Mark these subscriptions as recently used.
    await db.pushSubscription.updateMany({ where: { endpoint: { in: subscriptions.map((s) => s.endpoint) } }, data: { lastUsedAt: new Date() } })

    const since = new Date(Date.now() - DAY_MS)

    if (message.clubId) {
      const clubBatches = await db.pushJob.groupBy({
        by: ['batchId'],
        where: { clubId: message.clubId, createdAt: { gte: since }, batchId: { not: null } },
      })
      if (clubBatches.length >= clubDailyCap()) {
        console.warn('[push] daily club cap reached', { clubId: message.clubId, count: clubBatches.length })
        return
      }
    }

    const targetUserIds = [...new Set(subscriptions.map((item) => item.userId))]
    const userBatches = await db.pushJob.groupBy({
      by: ['userId', 'batchId'],
      where: { userId: { in: targetUserIds }, createdAt: { gte: since }, batchId: { not: null } },
    })
    const userCounts = new Map<string, number>()
    for (const row of userBatches) {
      userCounts.set(row.userId, (userCounts.get(row.userId) ?? 0) + 1)
    }

    const cap = userDailyCap()
    const overCapUsers = targetUserIds.filter((userId) => (userCounts.get(userId) ?? 0) >= cap)
    if (overCapUsers.length > 0) {
      console.warn('[push] daily user cap reached', { users: overCapUsers.length, cap })
    }
    const allowed = subscriptions.filter((item) => (userCounts.get(item.userId) ?? 0) < cap)
    if (allowed.length === 0) return

    const batchId = crypto.randomUUID()
    await db.pushJob.createMany({
      data: allowed.map((item) => ({
        userId: item.userId,
        clubId: message.clubId ?? null,
        ...(message.authorization ? { authorization: message.authorization } : {}),
        ...(message.authorization?.kind === 'chat' ? { nextAttemptAt: new Date(Date.now() + 30000) } : {}),
        batchId,
        endpoint: item.endpoint,
        p256dh: item.p256dh,
        auth: item.auth,
        title: message.title,
        body: message.body,
        url: message.url ?? null,
      })),
    })
  } catch (error) {
    console.error('[push] enqueue failed', error instanceof Error ? error.message : error)
  }
}
