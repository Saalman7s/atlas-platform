import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { activeSocialAccountIds } from '@/lib/governance/social-accounts'
import { appendDirectMessage, canSendDirectMessage, messageContentSchema, unreadDirectMessages } from '@/lib/direct-messages'

const sendSchema = z.object({ toUserId: z.string().trim().min(1).max(128), content: messageContentSchema })

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !(await activeSocialAccountIds([session.user.id])).has(session.user.id)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'private, no-store' } })
  }

  try {
    if (request.nextUrl.searchParams.get('summary') === 'unread') {
      const counts = await unreadDirectMessages(session.user.id)
      return NextResponse.json({ unreadCount: [...counts.values()].reduce((total, count) => total + count, 0) }, { headers: { 'Cache-Control': 'private, no-store' } })
    }
    const convs = await db.conversation.findMany({
      where: { OR: [{ userAId: session.user.id }, { userBId: session.user.id }] },
      include: {
        userA: { select: { id: true, displayName: true, username: true } },
        userB: { select: { id: true, displayName: true, username: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { lastMessageAt: 'desc' },
      take: 100,
    })

    const counts = await unreadDirectMessages(session.user.id, convs.map(({ id }) => id))
    return NextResponse.json({
      conversations: convs.map((c) => {
        const other = c.userAId === session.user.id ? c.userB : c.userA
        const last = c.messages[0]
        return {
          id: c.id,
          name: other.displayName ?? other.username,
          lastMessage: last?.body ?? '',
          time: last ? new Date(last.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '',
          unread: counts.get(c.id) ?? 0,
        }
      }),
    }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (e) {
    console.error('Messages fetch error:', e)
    return NextResponse.json({ conversations: [], error: 'unavailable' }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const senderId = session?.user?.id
  if (!senderId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const parsed = sendSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'گیرنده یا متن پیام معتبر نیست.' }, { status: 400 })
  const { toUserId, content } = parsed.data

  try {
    const message = await db.$transaction(async (tx) => {
      if (!await canSendDirectMessage(tx, senderId, toUserId)) return null
      const [userAId, userBId] = [senderId, toUserId].sort()
      const existing = await tx.conversation.findFirst({
        where: { OR: [{ userAId, userBId }, { userAId: userBId, userBId: userAId }] },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true },
      })
      const conversation = existing ?? await tx.conversation.upsert({
        where: { userAId_userBId: { userAId, userBId } },
        create: { userAId, userBId },
        update: { userAId },
        select: { id: true },
      })
      return appendDirectMessage(tx, conversation.id, senderId, content)
    })
    if (!message) return NextResponse.json({ error: 'ارسال پیام به این کاربر مجاز نیست.' }, { status: 403 })
    return NextResponse.json({ message, conversationId: message.conversationId }, { status: 201 })
  } catch (e) {
    console.error('Message send error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
