import { z } from 'zod'
import { db, type Prisma, type ConversationMemberRole } from '@/lib/db'
import { db as foundation } from '@/bonyad/lib/db'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { hasLevelTwo } from '@/lib/governance/level-two'
import { access, ChatError, identities, lockRoom, management } from './access'
import { direct, identifier } from './messages'
import { audience } from './recipients'
import { invalidate, personal } from './transport'

const title = z.string().trim().min(1).max(100)
const createSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('DIRECT'), toUserId: identifier }),
  z.strictObject({ kind: z.literal('GROUP'), growthClubId: identifier }),
  z.strictObject({ kind: z.literal('CHANNEL'), title, official: z.boolean().default(false) }),
])

export async function createRoom(userId: string, body: unknown) {
  const input = createSchema.parse(body)
  if (input.kind === 'DIRECT') return db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR NO KEY UPDATE`
    const existing = await tx.conversation.count({ where: { createdById: userId, createdAt: { gt: new Date(Date.now() - 60000) } } })
    if (existing >= 10) throw new ChatError(429)
    const room = await direct(tx, userId, input.toUserId)
    return { id: room.id }
  })
  const { org, admin, me } = await management(userId)
  const clubId = input.kind === 'GROUP' ? input.growthClubId : null
  const club = clubId ? me.clubs.get(clubId) : null
  if (clubId ? !club?.manager : !admin) throw new ChatError(403)
  return db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR NO KEY UPDATE`
    if (await tx.conversation.count({ where: { createdById: userId, createdAt: { gt: new Date(Date.now() - 60000) } } }) >= 10) throw new ChatError(429)
    const data = { kind: input.kind, organizationId: org, createdById: userId, growthClubId: clubId,
      title: input.kind === 'CHANNEL' ? input.title : club!.name.slice(0, 100), official: input.kind === 'CHANNEL' && input.official }
    const room = clubId ? await tx.conversation.upsert({ where: { growthClubId: clubId }, create: data, update: { growthClubId: clubId } })
      : await tx.conversation.create({ data })
    if (room.organizationId !== org) throw new ChatError(403)
    await enroll(tx, room.id, userId, room.createdById === userId ? 'OWNER' : 'ADMIN', clubId, club?.key ?? me.orgKey, room.lastSeq)
    return { id: room.id }
  })
}

async function enroll(tx: Prisma.TransactionClient, conversationId: string, userId: string, role: ConversationMemberRole,
  sourceClubId: string | null, sourceEpoch: string, floor: number) {
  const where = { conversationId_userId: { conversationId, userId } }
  const old = await tx.conversationMember.findUnique({ where })
  if (old && !old.leftAt && old.sourceEpoch === sourceEpoch && old.role === role) return false
  if (!old || old.leftAt) {
    const count = await tx.conversationMember.count({ where: { conversationId, leftAt: null } })
    if (count >= 500) throw new ChatError(409)
  }
  if (role === 'ADMIN' && await tx.conversationMember.count({ where: { conversationId, leftAt: null, role } }) >= 20) throw new ChatError(409)
  const data = { role, sourceClubId, sourceEpoch, visibleAfter: floor, lastReadSeq: floor, leftAt: null, joinedAt: new Date(), mutedAt: null, lastReadAt: null }
  await tx.conversationMember.upsert({ where, create: { conversationId, userId, ...data }, update: data })
  return true
}

const change = z.strictObject({ userId: identifier, clubId: identifier.optional(), role: z.enum(['ADMIN','MEMBER','FOLLOWER']).optional(),
  reauthPassword: z.string().max(128).optional() })

export async function changeMember(userId: string, id: string, body: unknown, remove: boolean) {
  const input = change.parse(body)
  if (input.userId === userId) throw new ChatError(403)
  const { org, admin, clubs } = await management(userId)
  const target = (await identities(org, [input.userId])).get(input.userId)
  const proof = input.role === 'ADMIN' && admin ? await verifyCurrentPassword(userId, 'foundation', input.reauthPassword) : null
  const touched = await db.$transaction(async tx => {
    await lockRoom(tx, id)
    const room = await tx.conversation.findFirst({ where: { id, organizationId: org, archivedAt: null } })
    if (!room || room.kind === 'DIRECT') throw new ChatError(404)
    const where = { conversationId_userId: { conversationId: id, userId: input.userId } }
    const prev = await tx.conversationMember.findUnique({ where })
    if (prev?.role === 'OWNER') throw new ChatError(403)
    const group = room.kind === 'GROUP'
    const currentPublisher = !group && prev?.role === 'ADMIN' && !prev.leftAt
    const publisher = remove ? currentPublisher : input.role === 'ADMIN'
    if (currentPublisher && !publisher) throw new ChatError(403)
    if (publisher && !group) {
      if (!admin || !proof) throw new ChatError(403)
      await proof.assertCurrent({ social: tx })
    }
    const clubId = group ? room.growthClubId : input.clubId
    if (group || !publisher) {
      if (!clubId || !clubs.some(c => c.id === clubId)) throw new ChatError(403)
      if (prev && !prev.leftAt && prev.sourceClubId !== clubId) throw new ChatError(403)
    }
    let event = 'عضویت تازه ثبت شد.'
    if (remove) {
      if (!prev || prev.leftAt) throw new ChatError(404)
      await tx.conversationMember.update({ where, data: { leftAt: new Date() } })
      event = 'عضویت پایان یافت.'
    } else {
      if (!target) throw new ChatError(403)
      if (publisher && (group || input.role !== 'ADMIN' || !await hasLevelTwo(input.userId))) throw new ChatError(403)
      const key = publisher ? target.orgKey : target.clubs.get(clubId!)?.key
      if (!key) throw new ChatError(403)
      if (!await enroll(tx, id, input.userId, publisher ? 'ADMIN' : group ? 'MEMBER' : 'FOLLOWER', publisher ? null : clubId!, key, room.lastSeq)) return []
      if (publisher) event = 'مدیر کانال تعیین شد.'
    }
    await tx.message.create({ data: { conversationId: id, senderId: userId, kind: 'SYSTEM', body: event } })
    return (await audience(tx, room, userId)).map(s => s.userId)
  })
  await invalidate([...touched, userId, input.userId].map(personal))
  return { ok: true }
}

export async function directory(userId: string, clubId?: string, term = '') {
  const { org, clubs, admin } = await management(userId)
  if (clubId && !clubs.some(c => c.id === clubId)) throw new ChatError(403)
  const channels = await db.conversation.findMany({ where: { organizationId: org, kind: 'CHANNEL', archivedAt: null },
    select: { id: true, title: true }, orderBy: { title: 'asc' }, take: 100 })
  const users = clubId || admin ? await foundation.user.findMany({ where: {
    isActive: true, id: { not: userId }, memberships: { some: { active: true, organizationId: org } },
    ...(clubId && { growthClubMemberships: { some: { clubId, status: 'ACTIVE' } } }),
    ...(term && { name: { contains: term.slice(0, 80), mode: 'insensitive' } }),
  }, select: { id: true, name: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }], take: 50 }) : []
  const allowed = await identities(org, users.map(u => u.id))
  return { clubs, channels, admin, users: users.filter(u => allowed.has(u.id)) }
}

const patchSchema = z.union([z.strictObject({ muted: z.boolean() }), z.strictObject({
  title: title.optional(), description: z.string().trim().max(500).optional(), archived: z.boolean().optional(),
})])

export async function patchRoom(userId: string, id: string, raw: unknown) {
  const input = patchSchema.parse(raw)
  await db.$transaction(async tx => {
    await lockRoom(tx, id)
    const { room } = await access(tx, id, userId)
    if ('muted' in input) {
      await tx.conversationMember.update({ where: { conversationId_userId: { conversationId: id, userId } },
        data: { mutedAt: input.muted ? new Date() : null } })
      return
    }
    const { org, admin, clubs } = await management(userId)
    if (room.organizationId !== org || !(room.kind === 'GROUP' ? clubs.some(c => c.id === room.growthClubId) : admin)) throw new ChatError(403)
    await tx.conversation.update({ where: { id }, data: { title: input.title, description: input.description,
      archivedAt: input.archived === undefined ? undefined : input.archived ? new Date() : null } })
  })
  return { ok: true }
}
