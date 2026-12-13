import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { assertSocialAdministrator, getSocialAdministrator } from '@/lib/governance/social-admin'
import { governanceResponse } from '@/lib/governance/errors'
import { z } from 'zod'

const privateHeaders = { 'Cache-Control': 'private, no-store' }

export async function GET(request?: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders })
  const userId = session.user.id
  const unread = db.notification.count({ where: { userId, readAt: null } })
  if (request?.nextUrl.searchParams.get('summary') === 'unread') {
    return NextResponse.json({ unreadCount: await unread }, { headers: privateHeaders })
  }
  const [unreadCount, notifications] = await Promise.all([
    unread,
    db.notification.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 50 }),
  ])
  return NextResponse.json({ notifications: notifications.map((notification) => ({ ...notification, isRead: notification.readAt !== null })), unreadCount }, { headers: privateHeaders })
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

const broadcast = z.object({ title: z.string().trim().max(120).optional(), body: z.string().trim().min(1).max(200), reauthPassword: z.unknown().optional() })

export async function POST(req: NextRequest) {
  try {
    const actor = await getSocialAdministrator()
    if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders })
    const parsed = broadcast.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: 'متن اعلان معتبر نیست.' }, { status: 422, headers: privateHeaders })
    const { reauthPassword, title, body } = parsed.data
    const proof = await verifyCurrentPassword(actor.id, 'social', reauthPassword)
    const text = title ? `${title}: ${body}` : body
    const count = await db.$transaction(async (tx) => {
      await assertSocialAdministrator(actor.id, tx)
      await proof.assertCurrent({ social: tx })
      const users = await tx.user.findMany({ where: { id: { not: actor.id }, isActive: true, accountStatus: 'active' }, select: { id: true } })
      await tx.notification.createMany({ data: users.map(({ id }) => ({ userId: id, actorId: actor.id, type: 'message', snippet: text.slice(0, 200) })) })
      await tx.governanceAudit.create({ data: { actorId: actor.id, targetId: actor.id, action: 'SOCIAL_BROADCAST', details: { recipients: users.length } } })
      return users.length
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ ok: true, count }, { headers: privateHeaders })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'ارسال اعلان انجام نشد.' }, { status: 500, headers: privateHeaders })
  }
}
