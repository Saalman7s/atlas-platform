import { db } from '@/lib/db'
import { hasVapidKeys, type PushMessage } from '@/lib/web-push'
import { startPushWorker } from '@/lib/push-queue'

// Store one durable job per device. The worker sends it and retries failures.
export async function queuePushToUsers(userIds: string[], message: PushMessage) {
  if (!hasVapidKeys() || userIds.length === 0) return

  try {
    startPushWorker()

    const subscriptions = await db.pushSubscription.findMany({
      where: { userId: { in: userIds } },
      select: { userId: true, endpoint: true, p256dh: true, auth: true },
    })
    if (subscriptions.length === 0) return

    await db.pushJob.createMany({
      data: subscriptions.map((item) => ({
        userId: item.userId,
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
