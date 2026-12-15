import { z } from 'zod'
import { db, type Prisma } from '@/lib/db'
import { canSendDirectMessage, messageContentSchema } from '@/lib/direct-messages'
import { queuePushToUsers } from '@/lib/push'
import { access, ChatError, lockRoom } from './access'
import { audience } from './recipients'
import { invalidate, personal } from './transport'

export const identifier = z.string().trim().min(1).max(128)
export const sendInput = z.object({
  content: messageContentSchema, clientId: z.string().regex(/^[\w-]{1,80}$/).optional(),
  mentionIds: z.array(identifier).max(10).optional(),
})
type Input = z.infer<typeof sendInput>
export const person = { id: true, displayName: true, username: true } as const

export async function direct(tx: Prisma.TransactionClient, sender: string, to: string) {
  if (sender === to || !await canSendDirectMessage(tx, sender, to)) throw new ChatError(403)
  const [userAId, userBId] = [sender, to].sort()
  const existing = await tx.conversation.findFirst({
    where: { kind: 'DIRECT', OR: [{ userAId, userBId }, { userAId: userBId, userBId: userAId }] },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  })
  return existing ?? tx.conversation.upsert({
    where: { userAId_userBId: { userAId, userBId } }, create: { userAId, userBId, createdById: sender }, update: { userAId },
  })
}

export async function send(userId: string, target: { id: string; legacy?: boolean } | { to: string }, input: Input) {
  const result = await db.$transaction(async tx => {
    // Serialize retries and the shared send budget for this sender, across app instances.
    await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR NO KEY UPDATE`
    const id = 'to' in target ? (await direct(tx, userId, target.to)).id : target.id
    await lockRoom(tx, id)
    if ('legacy' in target && target.legacy) {
      const directRoom = await tx.conversation.findFirst({ where: { id, kind: 'DIRECT' } })
      if (!directRoom) throw new ChatError(404)
      if (![directRoom.userAId, directRoom.userBId].includes(userId)) throw new ChatError(403)
    }
    const { room, canSend, seat } = await access(tx, id, userId)
    if (!canSend) throw new ChatError(403)
    if (room.kind === 'DIRECT') {
      const to = room.userAId === userId ? room.userBId : room.userAId
      if (!to || !await canSendDirectMessage(tx, userId, to)) throw new ChatError(403)
    }
    if (input.clientId) {
      const existing = await tx.message.findUnique({ where: { conversationId_senderId_clientId: {
        conversationId: id, senderId: userId, clientId: input.clientId,
      } } })
      if (existing) {
        if (existing.sequence <= seat.visibleAfter || existing.body !== input.content) throw new ChatError(409)
        return { message: existing, live: [], push: [], duplicate: true }
      }
    }
    const recent = await tx.message.count({ where: { senderId: userId, createdAt: { gte: new Date(Date.now() - 60000) } } })
    if (recent >= 60) throw new ChatError(429)
    const recipients = await audience(tx, room, userId)
    const message = await tx.message.create({ data: { conversationId: id, senderId: userId, clientId: input.clientId, body: input.content } })
    const notify = recipients.filter(s => s.notify)
    const authorization = { kind: 'chat' as const, messageId: message.id, conversationId: id, sequence: message.sequence }
    if (notify.length) await tx.notification.createMany({ data: notify.map(s => ({
      userId: s.userId, actorId: userId, type: 'governance', authorization,
    })) })
    const push = notify.filter(s => room.kind === 'DIRECT' || room.official || input.mentionIds?.includes(s.userId)).map(s => s.userId)
    return { message, live: [userId, ...recipients.map(s => s.userId)], push, duplicate: false }
  }, { timeout: 10000 })
  if (!result.duplicate) {
    await Promise.all([invalidate(result.live.map(personal)), result.push.length && queuePushToUsers(result.push, {
      title: 'رشدانه‌+', body: 'پیام تازه دارید.', url: '/dashboard/messages',
      authorization: { kind: 'chat', messageId: result.message.id },
    }).catch(() => console.warn('[messaging] push enqueue failed'))])
  }
  return { message: result.message, conversationId: result.message.conversationId, duplicate: result.duplicate }
}

const page = z.object({ before: identifier.optional(), after: identifier.optional(), limit: z.coerce.number().int().min(1).max(100).default(40) })
  .refine(x => !(x.before && x.after))

async function position(tx: Prisma.TransactionClient, id: string, messageId: string, floor: number) {
  const row = await tx.message.findFirst({ where: { id: messageId, conversationId: id, sequence: { gt: floor } },
    select: { sequence: true, createdAt: true } })
  if (!row) throw new ChatError(400)
  return row
}

export async function history(id: string, userId: string, query: URLSearchParams) {
  const { before, after, limit } = page.parse(Object.fromEntries(query))
  const { seat, room, canSend } = await access(db, id, userId)
  const cursor = before || after
  const point = cursor ? await position(db, id, cursor, seat.visibleAfter) : null
  const rows = await db.message.findMany({
    where: { conversationId: id, sequence: { gt: after ? point!.sequence : seat.visibleAfter, lt: before ? point!.sequence : undefined } },
    orderBy: { sequence: after ? 'asc' : 'desc' }, take: limit + 1,
    select: { id: true, senderId: true, sequence: true, kind: true, body: true, createdAt: true, sender: { select: person } },
  })
  const messages = rows.slice(0, limit).map(m => ({ ...m, mine: m.senderId === userId }))
  const peer = room.kind === 'DIRECT' ? await db.user.findUnique({ where: { id: (room.userAId === userId ? room.userBId : room.userAId)! }, select: person }) : null
  const allowed = canSend && (!peer || await canSendDirectMessage(db, userId, peer.id))
  return { messages: after ? messages : messages.reverse(), hasMore: rows.length > limit,
    conversation: { id, kind: room.kind, title: room.title ?? peer?.displayName ?? peer?.username, peerId: peer?.id,
      role: seat.role, muted: !!seat.mutedAt, canSend: allowed, archived: !!room.archivedAt, description: room.description, floor: seat.visibleAfter } }
}

export async function markRead(id: string, userId: string, messageId: string) {
  const changed = await db.$transaction(async tx => {
    await lockRoom(tx, id)
    const { room, seat } = await access(tx, id, userId)
    const marker = await position(tx, id, messageId, seat.visibleAfter)
    if (marker.sequence <= seat.lastReadSeq) return false
    await tx.conversationMember.update({ where: { conversationId_userId: { conversationId: id, userId } },
      data: { lastReadSeq: marker.sequence, lastReadAt: marker.createdAt } })
    if (room.kind === 'DIRECT') await tx.conversation.update({ where: { id },
      data: room.userAId === userId ? { aLastReadAt: marker.createdAt } : { bLastReadAt: marker.createdAt } })
    await tx.$executeRaw`UPDATE "Notification" n SET "readAt"=NOW() FROM "Message" m
      WHERE n."userId"=${userId} AND n."readAt" IS NULL AND n.authorization->>'kind'='chat'
      AND n.authorization->>'messageId'=m.id AND m."conversationId"=${id} AND m.sequence<=${marker.sequence}`
    return true
  })
  if (changed) await invalidate([personal(userId)])
  return { ok: true }
}
