import { z } from 'zod'
import { db, Prisma } from '@/lib/db'

export const messageContentSchema = z.string().trim().min(1).max(4000)

export async function canSendDirectMessage(tx: Prisma.TransactionClient, senderId: string, recipientId: string) {
  const participants = [...new Set([senderId, recipientId])]
  const [accounts, block] = await Promise.all([
    tx.user.count({ where: { id: { in: participants }, isActive: true, accountStatus: 'active' } }),
    tx.block.findFirst({
      where: {
        OR: [
          { blockerId: senderId, blockedId: recipientId },
          { blockerId: recipientId, blockedId: senderId },
        ],
      },
      select: { blockerId: true },
    }),
  ])
  return accounts === participants.length && !block
}

export async function appendDirectMessage(tx: Prisma.TransactionClient, conversationId: string, senderId: string, body: string) {
  const message = await tx.message.create({ data: { conversationId, senderId, body } })
  await tx.conversation.updateMany({
    where: { id: conversationId, OR: [{ lastMessageAt: null }, { lastMessageAt: { lt: message.createdAt } }] },
    data: { lastMessageAt: message.createdAt },
  })
  return message
}


export async function unreadDirectMessages(userId: string, ids?: string[]) {
  if (ids?.length === 0) return new Map<string, number>()
  const limited = ids ? Prisma.sql`AND c."id" IN (${Prisma.join(ids)})` : Prisma.empty
  const rows = await db.$queryRaw<{ id: string; unread: number }[]>`
    SELECT c."id", COUNT(*)::int AS unread
    FROM "Conversation" c
    JOIN "Message" m ON m."conversationId" = c."id"
    WHERE m."senderId" <> ${userId}
      AND ((c."userAId" = ${userId} AND (c."aLastReadAt" IS NULL OR m."createdAt" > c."aLastReadAt"))
        OR (c."userBId" = ${userId} AND (c."bLastReadAt" IS NULL OR m."createdAt" > c."bLastReadAt")))
      ${limited}
    GROUP BY c."id"
  `
  return new Map(rows.map(({ id, unread }) => [id, unread]))
}
