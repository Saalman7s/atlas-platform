import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const convs = await db.conversation.findMany({
      where: { OR: [{ userAId: session.user.id }, { userBId: session.user.id }] },
      include: {
        userA: { select: { id: true, displayName: true, username: true } },
        userB: { select: { id: true, displayName: true, username: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
      orderBy: { lastMessageAt: 'desc' },
    })

    return NextResponse.json({
      conversations: convs.map((c) => {
        const other = c.userAId === session.user.id ? c.userB : c.userA
        const last = c.messages[0]
        return {
          id: c.id,
          name: other.displayName ?? other.username,
          lastMessage: last?.body ?? '',
          time: last ? new Date(last.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) : '',
          unread: 0,
        }
      }),
    })
  } catch (e) {
    console.error('Messages fetch error:', e)
    return NextResponse.json({ conversations: [], error: 'unavailable' }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { toUserId, content } = body
    if (!toUserId || !content?.trim()) return NextResponse.json({ error: 'required' }, { status: 400 })

    let conv = await db.conversation.findFirst({
      where: { OR: [{ userAId: session.user.id, userBId: toUserId }, { userAId: toUserId, userBId: session.user.id }] },
    })
    if (!conv) {
      conv = await db.conversation.create({ data: { userAId: session.user.id, userBId: toUserId } })
    }
    const msg = await db.message.create({
      data: { conversationId: conv.id, senderId: session.user.id, body: content.trim() },
    })
    await db.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: new Date() } })
    return NextResponse.json({ message: msg, conversationId: conv.id }, { status: 201 })
  } catch (e) {
    console.error('Message send error:', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
