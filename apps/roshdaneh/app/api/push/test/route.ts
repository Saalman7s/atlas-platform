import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/bonyad/lib/db'
import { hasVapidKeys, pushEndpointHost, sendWebPush } from '@/lib/web-push'

export async function POST() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (!hasVapidKeys()) {
    return NextResponse.json({ error: 'کلید پوش روی سرور تنظیم نشده است.' }, { status: 400 })
  }

  const subscriptions = await db.pushSubscription.findMany({ where: { userId: session.user.id } })
  if (subscriptions.length === 0) {
    return NextResponse.json({ error: 'اول پوش را روی این دستگاه فعال کنید.' }, { status: 404 })
  }

  const results = await Promise.all(
    subscriptions.map(async (item) => {
      const result = await sendWebPush(
        { endpoint: item.endpoint, p256dh: item.p256dh, auth: item.auth },
        {
          title: 'اعلان آزمایشی',
          body: 'پوش مرورگر درست کار می‌کند.',
          url: '/dashboard/notifications',
        },
      )
      if (!result.ok) {
        console.error('[push] test send failed', {
          host: pushEndpointHost(item.endpoint),
          status: result.status,
          error: result.error,
        })
      }
      if (result.gone) {
        await db.pushSubscription.deleteMany({ where: { id: item.id } }).catch(() => {})
      }
      return result
    }),
  )

  const sent = results.filter((r) => r.ok).length
  return NextResponse.json({ ok: sent > 0, sent, total: results.length })
}
