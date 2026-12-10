import { db } from '@/lib/db'
import { hasVapidKeys, sendWebPush, type PushMessage } from '@/lib/web-push'

async function sendPushToUsers(userIds: string[], message: PushMessage) {
  if (!hasVapidKeys() || userIds.length === 0) return

  const subscriptions = await db.pushSubscription.findMany({ where: { userId: { in: userIds } } })
  if (subscriptions.length === 0) return

  await Promise.all(
    subscriptions.map(async (item) => {
      const result = await sendWebPush(
        { endpoint: item.endpoint, p256dh: item.p256dh, auth: item.auth },
        message,
      )
      if (result.gone) {
        await db.pushSubscription.deleteMany({ where: { id: item.id } }).catch(() => {})
      }
    }),
  )
}

// Push runs after the HTTP response: requests never wait for the push service.
let queue: Promise<void> = Promise.resolve()

export function queuePushToUsers(userIds: string[], message: PushMessage) {
  if (!hasVapidKeys() || userIds.length === 0) return
  queue = queue.then(() => sendPushToUsers(userIds, message)).catch(() => {})
}
