import { z } from 'zod'
import { db, type Prisma } from '@/bonyad/lib/db'
import { normalizeMobile } from '@/bonyad/lib/registration'
import { guardianLinksApprove, guardianLinksManage, type ClubScope } from '@/bonyad/lib/clubs/access'
import { auditFoundation, beginFoundationChange, requireFoundationPermission } from '@/lib/governance/foundation-admin'
import { GovernanceError } from '@/lib/governance/errors'
import { guardianCapabilities } from '@/lib/governance/guardian'
import { activeSocialAccountIds } from '@/lib/governance/social-accounts'
import { hasLevelTwo } from '@/lib/governance/level-two'
import { authorize, organizationMemberScope } from '@/lib/governance/policy'

const id = z.string().min(1).max(100)
const contact = z.string().trim().min(1).max(200)
const password = z.unknown().optional()
const permissions = z.array(z.enum(guardianCapabilities)).min(1).max(guardianCapabilities.length).transform((items) => [...new Set(items)])
const expiry = z.iso.datetime({ offset: true }).transform((value) => new Date(value)).nullable().optional()
export const proposal = z.strictObject({ guardian: contact, child: contact, permissions, expiresAt: expiry, reauthPassword: password })
export const change = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('approve'), id, verificationRef: z.string().trim().min(3).max(120), reauthPassword: password }),
  z.strictObject({ action: z.literal('permissions'), id, permissions, expiresAt: expiry, reauthPassword: password }),
  z.strictObject({ action: z.literal('revoke'), id, reauthPassword: password }),
  z.strictObject({ action: z.literal('announce'), id, title: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(1000), reauthPassword: password }),
])
export const directoryQuery = z.strictObject({
  id: id.optional(), offset: z.coerce.number().int().min(0).max(100_000).default(0),
})

const member = { select: { id: true, name: true } } as const
const linkSelect = {
  id: true, guardianId: true, childId: true, permissions: true, createdById: true, createdAt: true,
  approvedById: true, approvedAt: true, verificationRef: true, expiresAt: true, revokedById: true, revokedAt: true,
  guardian: member, child: member,
} satisfies Prisma.GuardianLinkSelect

type Actor = Pick<ClubScope, 'userId' | 'organizationId'>
type Change = z.infer<typeof change>

export async function guardianDirectory(scope: Actor, query: z.infer<typeof directoryQuery>) {
  await requireFoundationPermission(scope.userId, scope.organizationId, guardianLinksManage)
  if (query.id) {
    const link = await db.guardianLink.findFirst({ where: { id: query.id, organizationId: scope.organizationId }, select: linkSelect })
    if (!link) throw new GovernanceError('GUARDIAN_LINK_NOT_FOUND')
    const history = await db.governanceAudit.findMany({
      where: { scopeId: scope.organizationId, targetId: link.id, action: { startsWith: 'GUARDIAN_LINK_' } },
      select: { id: true, actorId: true, action: true, createdAt: true, details: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: query.offset, take: 51,
    })
    return { link, history: history.slice(0, 50), nextOffset: history.length > 50 ? query.offset + 50 : null }
  }
  const links = await db.guardianLink.findMany({
    where: { organizationId: scope.organizationId }, select: linkSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: query.offset, take: 51,
  })
  const now = new Date()
  return { links: links.slice(0, 50).map((link) => ({ ...link, expired: Boolean(link.expiresAt && link.expiresAt <= now) })), nextOffset: links.length > 50 ? query.offset + 50 : null }
}

async function memberByContact(tx: Prisma.TransactionClient, organizationId: string, value: string) {
  const members = await tx.organizationMembership.findMany({
    where: { organizationId, active: true, user: { isActive: true, OR: [{ id: value }, { phone: { in: [...new Set([value, normalizeMobile(value) ?? value])] } }, { email: value.toLowerCase() }] } },
    select: { userId: true }, take: 2,
  })
  if (members.length !== 1) throw new GovernanceError('GUARDIAN_LINK_NOT_FOUND')
  return members[0].userId
}

async function requireGuardian(tx: Prisma.TransactionClient, guardianId: string) {
  if (!(await activeSocialAccountIds([guardianId])).has(guardianId)) throw new GovernanceError('GUARDIAN_LINK_NOT_FOUND')
  if (!await hasLevelTwo(guardianId, tx)) throw new GovernanceError('GUARDIAN_L2_REQUIRED')
}

function future(expiry: Date | null | undefined, now: Date) {
  if (expiry && (!Number.isFinite(expiry.getTime()) || expiry <= now)) throw new GovernanceError('GUARDIAN_INVALID_WINDOW')
}

async function ensureActiveMembers(tx: Prisma.TransactionClient, organizationId: string, guardianId: string, childId: string) {
  const count = await tx.organizationMembership.count({
    where: { organizationId, active: true, userId: { in: [guardianId, childId] }, user: { isActive: true } },
  })
  if (count !== 2) throw new GovernanceError('GUARDIAN_LINK_NOT_FOUND')
  await requireGuardian(tx, guardianId)
}

export async function proposeGuardianLink(scope: Actor, input: z.infer<typeof proposal>) {
  const confirm = await beginFoundationChange(scope.userId, scope.organizationId, input.reauthPassword, guardianLinksManage)
  try {
    return await db.$transaction(async (tx) => {
      const actor = await confirm(tx)
      const now = new Date()
      const [guardianId, childId] = await Promise.all([
        memberByContact(tx, actor.organizationId, input.guardian), memberByContact(tx, actor.organizationId, input.child),
      ])
      if (guardianId === childId || [guardianId, childId].includes(actor.userId)) throw new GovernanceError('SELF_ACTION')
      future(input.expiresAt, now)
      await requireGuardian(tx, guardianId)
      const link = await tx.guardianLink.create({
        data: { organizationId: actor.organizationId, guardianId, childId, permissions: input.permissions,
          createdById: actor.userId, createdAt: now, expiresAt: input.expiresAt },
        select: linkSelect,
      })
      await auditFoundation(tx, actor, link.id, 'GUARDIAN_LINK_PROPOSE', { guardianId, childId, permissions: input.permissions, expiresAt: link.expiresAt?.toISOString() ?? null })
      return link
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      throw new GovernanceError('GUARDIAN_LINK_CONFLICT')
    }
    throw error
  }
}

export async function changeGuardianLink(scope: Actor, input: Change) {
  const confirm = await beginFoundationChange(scope.userId, scope.organizationId, input.reauthPassword, guardianLinksManage)
  const result = await db.$transaction(async (tx) => {
    const actor = await confirm(tx)
    const link = await tx.guardianLink.findFirst({ where: { id: input.id, organizationId: actor.organizationId }, select: linkSelect })
    if (!link) throw new GovernanceError('GUARDIAN_LINK_NOT_FOUND')
    if (link.revokedAt) throw new GovernanceError('GUARDIAN_LINK_CONFLICT')
    const now = new Date()
    if (input.action === 'revoke') {
      const revoked = await tx.guardianLink.update({ where: { id: link.id }, data: { revokedAt: now, revokedById: actor.userId }, select: linkSelect })
      await auditFoundation(tx, actor, link.id, 'GUARDIAN_LINK_REVOKE')
      return { link: revoked }
    }
    if ([link.guardianId, link.childId].includes(actor.userId)) throw new GovernanceError('SELF_ACTION')
    if (link.expiresAt && link.expiresAt <= now) throw new GovernanceError('GUARDIAN_LINK_CONFLICT')
    await ensureActiveMembers(tx, actor.organizationId, link.guardianId, link.childId)
    if (input.action === 'approve') {
      const allowed = [link.guardianId, link.childId].every((subjectId) => authorize(actor.actor, guardianLinksApprove,
        organizationMemberScope(actor.organizationId, subjectId), { subjectId }).allowed)
      if (!allowed) throw new GovernanceError('FORBIDDEN')
      if (link.approvedAt) throw new GovernanceError('GUARDIAN_LINK_CONFLICT')
      const approved = await tx.guardianLink.update({ where: { id: link.id },
        data: { approvedAt: now, approvedById: actor.userId, verificationRef: input.verificationRef }, select: linkSelect })
      await auditFoundation(tx, actor, link.id, 'GUARDIAN_LINK_APPROVE')
      return { link: approved }
    }
    if (!link.approvedAt) throw new GovernanceError('GUARDIAN_LINK_CONFLICT')
    if (input.action === 'permissions') {
      future(input.expiresAt, now)
      const updated = await tx.guardianLink.update({ where: { id: link.id },
        data: { permissions: input.permissions, expiresAt: input.expiresAt }, select: linkSelect })
      await auditFoundation(tx, actor, link.id, 'GUARDIAN_LINK_PERMISSIONS', {
        previous: { permissions: link.permissions, expiresAt: link.expiresAt?.toISOString() ?? null },
        current: { permissions: updated.permissions, expiresAt: updated.expiresAt?.toISOString() ?? null },
      })
      return { link: updated }
    }
    if (!link.permissions.includes('ANNOUNCEMENTS')) throw new GovernanceError('GUARDIAN_LINK_CONFLICT')
    const announcement = await tx.guardianAnnouncement.create({
      data: { organizationId: actor.organizationId, childId: link.childId, publishedById: actor.userId, title: input.title, body: input.body },
      select: { id: true },
    })
    await auditFoundation(tx, actor, link.id, 'GUARDIAN_LINK_ANNOUNCE', { announcementId: announcement.id })
    return { link, announcementId: announcement.id }
  }, { isolationLevel: 'Serializable' })
  if (result.announcementId) {
    try {
      const { publishGuardianNotice } = await import('@/lib/governance/notifications')
      await publishGuardianNotice(scope.organizationId, [result.link.childId], 'announcement', result.announcementId)
    } catch (error) {
      console.error('[guardian-links] announcement notification failed', error instanceof Error ? error.name : 'unknown')
    }
  }
  return result.link
}
