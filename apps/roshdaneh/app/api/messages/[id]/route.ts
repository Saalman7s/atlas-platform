import { db } from '@/lib/db'
import { actor, ChatError } from '@/lib/messaging/access'
import { handle, json } from '@/lib/messaging/http'
import { markRead, person, sendInput, send } from '@/lib/messaging/messages'

type Context = { params: Promise<{ id: string }> }

export function GET(req: Request, ctx: Context) {
  return handle(req, async () => {
    const userId = await actor()
    const { id } = await ctx.params
    const room = await db.conversation.findFirst({
      where: { id, kind: 'DIRECT', OR: [{ userAId: userId }, { userBId: userId }] },
      include: { messages: { orderBy: { sequence: 'desc' }, take: 100 },
        userA: { select: person }, userB: { select: person } },
    })
    if (!room) throw new ChatError(404)
    if (room.messages.length) await markRead(id, userId, room.messages[0].id)
    return json({ conversation: { id, other: room.userAId === userId ? room.userB : room.userA },
      messages: room.messages.reverse().map(({ id, body, senderId, createdAt }) => ({ id, body, senderId, mine: senderId === userId, createdAt })) })
  })
}

export function POST(req: Request, ctx: Context) {
  return handle(req, async () => {
    const userId = await actor()
    const { id } = await ctx.params
    const result = await send(userId, { id, legacy: true }, sendInput.parse(await req.json()))
    return json({ message: { ...result.message, mine: true } }, result.duplicate ? 200 : 201)
  })
}
