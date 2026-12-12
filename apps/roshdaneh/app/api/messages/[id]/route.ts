import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  try {
    const conv = await db.conversation.findUnique({
      where: { id },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        userA: { select: { id: true, displayName: true, username: true } },
        userB: { select: { id: true, displayName: true, username: true } },
      },
    })
    if (!conv) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (conv.userAId !== session.user.id && conv.userBId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    // mark as read
    const isA = conv.userAId === session.user.id
    await db.conversation.update({
      where: { id },
      data: isA ? { aLastReadAt: new Date() } : { bLastReadAt: new Date() },
    })
    return NextResponse.json({
      conversation: {
        id: conv.id,
        other: conv.userAId === session.user.id ? conv.userB : conv.userA,
      },
      messages: conv.messages.map((m) => ({
        id: m.id,
        body: m.body,
        senderId: m.senderId,
        mine: m.senderId === session.user.id,
        createdAt: m.createdAt,
      })),
    })
  } catch (e) {
    console.error('messages GET error', e)
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  try {
    const conv = await db.conversation.findUnique({ where: { id } })
    if (!conv) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (conv.userAId !== session.user.id && conv.userBId !== session.user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await req.json()
    const content = String(body?.content ?? '').trim()
    if (!content) return NextResponse.json({ error: 'required' }, { status: 400 })

    const msg = await db.message.create({
      data: { conversationId: conv.id, senderId: session.user.id, body: content },
    })
    await db.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: new Date() } })
    return NextResponse.json({ message: { id: msg.id, body: msg.body, mine: true, createdAt: msg.createdAt } }, { status: 201 })
  } catch (e) {
    console.error('messages POST error', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}