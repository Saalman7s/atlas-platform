import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { appendDirectMessage, canSendDirectMessage, messageContentSchema } from '@/lib/direct-messages'

const replySchema = z.object({ content: messageContentSchema })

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
  const senderId = session?.user?.id
  if (!senderId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const parsed = replySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'متن پیام معتبر نیست.' }, { status: 400 })

  try {
    const result = await db.$transaction(async (tx) => {
      const conv = await tx.conversation.findUnique({ where: { id }, select: { userAId: true, userBId: true } })
      if (!conv) return { status: 404 } as const
      if (conv.userAId !== senderId && conv.userBId !== senderId) return { status: 403 } as const
      const recipientId = conv.userAId === senderId ? conv.userBId : conv.userAId
      if (!await canSendDirectMessage(tx, senderId, recipientId)) return { status: 403 } as const
      const message = await appendDirectMessage(tx, id, senderId, parsed.data.content)
      return { status: 201, message } as const
    })
    if (result.status === 404) return NextResponse.json({ error: 'گفت‌وگو پیدا نشد.' }, { status: 404 })
    if (result.status === 403) return NextResponse.json({ error: 'ارسال پیام در این گفت‌وگو مجاز نیست.' }, { status: 403 })
    const { message } = result
    return NextResponse.json({ message: { id: message.id, body: message.body, mine: true, createdAt: message.createdAt } }, { status: 201 })
  } catch (e) {
    console.error('messages POST error', e)
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
