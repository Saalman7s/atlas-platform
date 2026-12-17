import { getServerSession } from 'next-auth'
import { db as foundation } from '@/bonyad/lib/db'
import { canAccessClub, canAccessOrganization, getClubScope, messagingManage, messagingView, type ClubScope } from '@/bonyad/lib/clubs/access'
import { authOptions } from '@/lib/auth'
import { db, type Conversation, type ConversationMember, type Prisma } from '@/lib/db'
import { activeSocialAccountIds } from '@/lib/governance/social-accounts'

export class ChatError extends Error {
  constructor(readonly status: number) { super('Messaging request denied') }
}

export async function actor() {
  const id = (await getServerSession(authOptions))?.user?.id
  if (!id || !(await activeSocialAccountIds([id])).has(id)) throw new ChatError(401)
  return id
}

export async function organization(userId: string) {
  const scope = await getClubScope()
  if (!scope || scope.userId !== userId) throw new ChatError(403)
  if (!canAccessOrganization(scope, messagingView)) throw new ChatError(403)
  return scope
}

export type Identity = {
  orgKey: string
  admin: boolean
  clubs: Map<string, { key: string; manager: boolean; name: string }>
}

// The login bridge mirrors IDs. Never turn a contact match into a chat grant.
export async function identities(org: string, ids: string[], client: Prisma.TransactionClient = db) {
  const result = new Map<string, Identity>()
  if (!ids.length) return result
  const [users, active, conflicts] = await Promise.all([
    foundation.user.findMany({
      where: { id: { in: ids }, isActive: true, memberships: { some: { organizationId: org, active: true, organization: { active: true } } } },
      select: {
        id: true, memberships: { where: { organizationId: org }, select: { role: true, messagingEpoch: true } },
        registrationApplication: { select: { status: true, organizationId: true, messagingEpoch: true } },
        growthClubMemberships: {
          where: { status: 'ACTIVE', club: { organizationId: org, status: { not: 'CLOSED' } } },
          select: { clubId: true, messagingEpoch: true, role: true, club: { select: { name: true } } },
        },
      },
    }),
    activeSocialAccountIds(ids, client),
    client.userIdentityMap.findMany({ where: { OR: [{ bonyadUserId: { in: ids } }, { roshdanehUserId: { in: ids } }] },
      select: { bonyadUserId: true, roshdanehUserId: true } }),
  ])
  const conflicted = new Set(conflicts.flatMap(m => m.bonyadUserId === m.roshdanehUserId ? [] : [m.bonyadUserId, m.roshdanehUserId]))
  for (const u of users) {
    const m = u.memberships[0]
    const app = u.registrationApplication
    const admin = m?.role === 'ADMIN' || m?.role === 'SUPER_ADMIN'
    if (!m || !active.has(u.id) || conflicted.has(u.id)) continue
    if (!admin && (app?.organizationId !== org || app.status !== 'APPROVED')) continue
    const orgKey = m.messagingEpoch + ':' + (app?.messagingEpoch ?? '')
    result.set(u.id, { admin, orgKey, clubs: new Map(u.growthClubMemberships.map(c => [c.clubId, {
      key: orgKey + ':' + c.messagingEpoch, manager: c.role === 'OWNER' || c.role === 'MANAGER', name: c.club.name,
    }])) })
  }
  return result
}

export function eligible(room: Conversation, seat: ConversationMember, identity?: Identity) {
  if (seat.leftAt || seat.conversationId !== room.id) return false
  if (room.kind === 'DIRECT') return [room.userAId, room.userBId].includes(seat.userId)
  if (!identity || !seat.sourceEpoch) return false
  if (room.kind === 'GROUP' && room.growthClubId !== seat.sourceClubId) return false
  if (seat.sourceClubId) return identity.clubs.get(seat.sourceClubId)?.key === seat.sourceEpoch
  return room.kind === 'CHANNEL' && identity.orgKey === seat.sourceEpoch &&
    (seat.role === 'ADMIN' || (seat.role === 'OWNER' && identity.admin))
}

export async function access(tx: Prisma.TransactionClient, id: string, userId: string, scope?: ClubScope) {
  const seat = await tx.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId: id, userId } }, include: { conversation: true },
  })
  if (!seat || seat.leftAt) throw new ChatError(404)
  const room = seat.conversation
  let identity: Identity | undefined
  if (room.kind !== 'DIRECT') {
    const current = scope ?? await organization(userId).catch(error => {
      if (error instanceof ChatError) throw new ChatError(404)
      throw error
    })
    if (current.organizationId !== room.organizationId) throw new ChatError(404)
    if (!canAccessOrganization(current, messagingView)) throw new ChatError(404)
    identity = (await identities(current.organizationId, [userId], tx)).get(userId)
  }
  if (!eligible(room, seat, identity)) throw new ChatError(404)
  const canSend = !room.archivedAt && (room.kind !== 'CHANNEL' || seat.role === 'OWNER' || seat.role === 'ADMIN')
  return { room, seat, canSend, identity }
}

export async function lockRoom(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "Conversation" WHERE id = ${id} FOR UPDATE`
}

export async function management(userId: string) {
  const scope = await organization(userId)
  const me = (await identities(scope.organizationId, [userId])).get(userId)
  if (!me || !scope.levelTwoVerified) throw new ChatError(403)
  const clubs = [...me.clubs].filter(([, c]) => c.manager).map(([id, c]) => ({ id, name: c.name }))
  const canManageOrganization = me.admin && canAccessOrganization(scope, messagingManage)
  const canManageClub = clubs.some(({ id }) => canAccessClub(scope, id, messagingManage))
  if (!canManageOrganization && !canManageClub) throw new ChatError(403)
  return { org: scope.organizationId, admin: me.admin, clubs, me }
}
