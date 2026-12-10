import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const notifications = await db.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })
  const unreadCount = await db.notification.count({ where: { userId: session.user.id, readAt: null } })
  return NextResponse.json({
    notifications: notifications.map((n) => ({ ...n, isRead: n.readAt !== null })),
    unreadCount,
  })
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  if (body.all === true) {
    await db.notification.updateMany({
      where: { userId: session.user.id, readAt: null },
      data: { readAt: new Date() },
    })
  } else if (typeof body.id === 'string') {
    await db.notification.updateMany({
      where: { id: body.id, userId: session.user.id },
      data: { readAt: new Date() },
    })
  }

  const unreadCount = await db.notification.count({ where: { userId: session.user.id, readAt: null } })
  return NextResponse.json({ ok: true, unreadCount })
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = req.nextUrl.searchParams.get('id')
  const all = req.nextUrl.searchParams.get('all') === 'true'
  if (!id && !all) return NextResponse.json({ error: 'id is required' }, { status: 400 })

  if (all) {
    await db.notification.deleteMany({ where: { userId: session.user.id } })
  } else {
    await db.notification.deleteMany({ where: { id: id as string, userId: session.user.id } })
  }

  const unreadCount = await db.notification.count({ where: { userId: session.user.id, readAt: null } })
  return NextResponse.json({ ok: true, unreadCount })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const title = (body?.title ?? '').toString().trim()
  const text = (body?.body ?? '').toString().trim()
  if (!text) return NextResponse.json({ error: 'body is required' }, { status: 400 })

  try {
    const users = await db.user.findMany({ select: { id: true } })
    const snippet = title ? `${title}: ${text}` : text
    await db.notification.createMany({
      data: users
        .filter((u) => u.id !== session.user.id)
        .map((u) => ({
          userId: u.id,
          actorId: session.user.id,
          type: 'message',
          snippet: snippet.slice(0, 200),
        })),
    })
    return NextResponse.json({ ok: true, count: users.length - 1 })
  } catch {
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
