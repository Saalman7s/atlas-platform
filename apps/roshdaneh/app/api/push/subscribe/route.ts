import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { isAllowedPushEndpoint } from '@/lib/web-push'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const count = await db.pushSubscription.count({ where: { userId: session.user.id } })
  return NextResponse.json({ count })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const endpoint = typeof body?.endpoint === 'string' ? body.endpoint : ''
  const p256dh = typeof body?.keys?.p256dh === 'string' ? body.keys.p256dh : ''
  const auth = typeof body?.keys?.auth === 'string' ? body.keys.auth : ''
  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json({ error: 'subscription is required' }, { status: 400 })
  }
  if (!isAllowedPushEndpoint(endpoint)) {
    return NextResponse.json({ error: 'آدرس پوش مجاز نیست.' }, { status: 400 })
  }

  const userAgent = req.headers.get('user-agent')?.slice(0, 300) || null
  await db.pushSubscription.upsert({
    where: { endpoint },
    update: { userId: session.user.id, p256dh, auth, userAgent },
    create: { userId: session.user.id, endpoint, p256dh, auth, userAgent },
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const endpoint = typeof body?.endpoint === 'string' ? body.endpoint : ''
  if (!endpoint) return NextResponse.json({ error: 'endpoint is required' }, { status: 400 })

  await db.pushSubscription.deleteMany({ where: { endpoint, userId: session.user.id } })
  return NextResponse.json({ ok: true })
}
