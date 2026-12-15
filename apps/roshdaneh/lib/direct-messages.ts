import { z } from 'zod'
import { type Prisma } from '@/lib/db'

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
