import { db, type Conversation, type Prisma } from '@/lib/db'
import { eligible, identities } from './access'
import { activeSocialAccountIds } from '@/lib/governance/social-accounts'

export async function audience(tx: Prisma.TransactionClient, room: Conversation, sender: string, only?: string[]) {
  const seats = await tx.conversationMember.findMany({
    where: { conversationId: room.id, leftAt: null, user: { NOT: { deniedTabs: { has: 'messages' } } }, userId: { not: sender, in: only } },
  })
  const ids = seats.map(s => s.userId)
  const [valid, blocks] = await Promise.all([
    room.organizationId ? identities(room.organizationId, ids, tx) : activeSocialAccountIds(ids, tx),
    tx.block.findMany({ where: { OR: [{ blockerId: sender, blockedId: { in: ids } }, { blockedId: sender, blockerId: { in: ids } }] },
      select: { blockerId: true, blockedId: true } }),
  ])
  const blocked = new Set(blocks.flatMap(b => [b.blockerId, b.blockedId]))
  return seats.filter(s => valid.has(s.userId) && eligible(room, s, valid instanceof Map ? valid.get(s.userId) : undefined))
    .map(s => ({ ...s, notify: !s.mutedAt && !blocked.has(s.userId) }))
}

export async function pendingRecipients(ids: readonly string[], messageId: string, push: boolean) {
  const message = await db.message.findUnique({ where: { id: messageId }, include: { conversation: true } })
  if (!message || message.conversation.archivedAt) return []
  const seats = await audience(db, message.conversation, message.senderId, [...ids])
  return seats.filter(s => s.visibleAfter < message.sequence && (!push || (s.notify && s.lastReadSeq < message.sequence))).map(s => s.userId)
}
