import { z } from 'zod'
import { db, Prisma } from '@/lib/db'
import { ChatError, identities, organization } from './access'
import { identifier, person } from './messages'

export async function inbox(userId: string, params: URLSearchParams, legacy = false) {
  const kind = legacy ? 'DIRECT' : z.enum(['DIRECT','GROUP','CHANNEL']).optional().parse(params.get('kind') || undefined)
  const filters: Prisma.ConversationMemberWhereInput[] = []
  if (!kind || kind === 'DIRECT') filters.push({ conversation: { kind: 'DIRECT', OR: [{ userAId: userId }, { userBId: userId }] } })
  if (kind !== 'DIRECT') {
    const scope = await organization(userId).catch(e => { if (!(e instanceof ChatError)) throw e; return null })
    const me = scope && (await identities(scope.organizationId, [userId])).get(userId)
    if (scope && me) {
      const organizationId = scope.organizationId
      if (kind !== 'GROUP') filters.push({ conversation: { organizationId, kind: 'CHANNEL' }, sourceClubId: null,
        role: { in: me.admin ? ['ADMIN', 'OWNER'] : ['ADMIN'] }, sourceEpoch: me.orgKey })
      for (const [club, { key }] of me.clubs) {
        filters.push({ sourceEpoch: key, sourceClubId: club, conversation: { organizationId, OR: [
          ...(!kind || kind === 'GROUP' ? [{ kind: 'GROUP' as const, growthClubId: club }] : []),
          ...(!kind || kind === 'CHANNEL' ? [{ kind: 'CHANNEL' as const }] : []),
        ] } })
      }
    }
  }
  const summary = params.get('summary') === 'unread'
  const cursor = params.get('cursor')
  const limit = legacy ? 100 : z.coerce.number().int().min(1).max(100).parse(params.get('limit') ?? 30)
  const where = { userId, leftAt: null, OR: filters }
  if (cursor && !await db.conversationMember.findFirst({ where: { ...where, conversationId: identifier.parse(cursor) } })) throw new ChatError(400)
  const seats = await db.conversationMember.findMany({ where,
    ...(summary ? {} : { take: limit + 1, ...(cursor && { cursor: { conversationId_userId: { conversationId: cursor, userId } }, skip: 1 }) }),
    orderBy: [{ conversation: { lastMessageAt: { sort: 'desc', nulls: 'last' } } }, { conversationId: 'desc' }],
    include: { conversation: { include: { userA: { select: person }, userB: { select: person } } } },
  })
  const rows = summary ? seats : seats.slice(0, limit)
  const counts = rows.length ? await db.$queryRaw<{ id: string; unread: number; body: string | null; time: Date | null }[]>`
    SELECT c."conversationId" AS id, l.body, l."createdAt" AS time,
    (SELECT count(*)::int FROM "Message" m WHERE m."conversationId"=c."conversationId"
      AND m.sequence>c."lastReadSeq" AND m."senderId"<>${userId}) AS unread
    FROM "ConversationMember" c LEFT JOIN LATERAL
      (SELECT body,"createdAt" FROM "Message" WHERE "conversationId"=c."conversationId" AND sequence>c."visibleAfter" ORDER BY sequence DESC LIMIT 1) l ON true
    WHERE c."userId"=${userId} AND c."leftAt" IS NULL AND c."conversationId" IN (${Prisma.join(rows.map(s => s.conversationId))})` : []
  if (summary) return { unreadCount: counts.reduce((n, r) => n + r.unread, 0) }
  const lookup = new Map(counts.map(c => [c.id, c]))
  return { conversations: rows.map(({ conversation: c, role, mutedAt }) => {
    const peer = c.userAId === userId ? c.userB : c.userA
    const last = lookup.get(c.id)
    return { id: c.id, kind: c.kind, name: c.title ?? peer?.displayName ?? peer?.username, role, muted: !!mutedAt,
      archived: !!c.archivedAt, lastMessage: last?.body ?? '', unread: last?.unread ?? 0,
      time: last?.time?.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran' }) ?? '' }
  }), nextCursor: seats.length > limit ? rows.at(-1)?.conversationId : null }
}
