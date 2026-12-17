import { z } from 'zod'
import { db, type Prisma } from '@/bonyad/lib/db'
import { loadClubScope, organizationPrivilege, type ClubScope } from '@/bonyad/lib/clubs/access'
import { auditFoundation, requireVerifiedTarget } from './foundation-admin'
import { hasLevelTwo } from './level-two'
import { GovernanceError } from './errors'
import { authorize, organizationScope, type Grant, type Scope } from './policy'
import { verifyCurrentPassword } from './reauth'
import { getDelegationSource, permitsDelegation, resolveScopeTargets, scopedRule, validRuleScope, type ScopedRule } from './scoped-roles'

const id = z.string().min(1).max(100)
const name = z.string().trim().min(2).max(100)
const date = z.iso.datetime({ offset: true }).transform((value) => new Date(value))
const confirm = z.unknown().optional()
const rules = z.array(scopedRule).min(1).max(12).refine((entries) => new Set(entries.map(({ action, resource }) => `${action}:${resource}`)).size === entries.length)

export const scopedChange = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('createRole'), name, rules, reauthPassword: confirm }),
  z.strictObject({ action: z.literal('createPosition'), name, reauthPassword: confirm }),
  z.strictObject({ action: z.literal('retireRole'), id, reauthPassword: confirm }),
  z.strictObject({ action: z.literal('retirePosition'), id, reauthPassword: confirm }),
  z.strictObject({ action: z.literal('replaceRole'), id, roleId: id, reauthPassword: confirm }),
  z.strictObject({ action: z.literal('revoke'), id, reauthPassword: confirm }),
  z.strictObject({ action: z.literal('assign'), userId: id, roleId: id.optional(), positionId: id.optional(),
    clubId: id.optional(), subdivisionId: id.optional(), delegatedFromId: id.optional(),
    startsAt: date.optional(), expiresAt: date, reauthPassword: confirm,
  }).refine((input) => Boolean(input.roleId) !== Boolean(input.positionId)
    && (!input.subdivisionId || Boolean(input.clubId)) && (!input.delegatedFromId || Boolean(input.roleId))),
])

export function canManageScopedRoles(scope: ClubScope) {
  return scope.levelTwoVerified && authorize(scope.actor, organizationPrivilege, organizationScope(scope.organizationId)).allowed
}

const assignmentSelect = {
  id: true, userId: true, clubId: true, subdivisionId: true, startsAt: true, expiresAt: true,
  assignedById: true, assignedAt: true, revokedAt: true, revokedById: true, delegatedFromId: true,
  user: { select: { name: true } },
  delegatedFrom: { select: { revokedAt: true, expiresAt: true, role: { select: { retiredAt: true } } } },
  role: { select: { id: true, name: true, retiredAt: true, rules: { select: { effect: true, delegable: true } } } }, position: { select: { id: true, name: true, retiredAt: true } },
} as const

export async function listScopedGovernance(scope: ClubScope, offset: number) {
  const admins = canManageScopedRoles(scope)
  const { organizationId } = scope
  const [assignments, roles, positions] = await Promise.all([
    db.governanceAssignment.findMany({
      where: { organizationId, ...(!admins && { OR: [{ userId: scope.userId }, { assignedById: scope.userId }] }) },
      select: assignmentSelect, orderBy: [{ assignedAt: 'desc' }, { id: 'desc' }], skip: offset, take: 101,
    }),
    admins ? db.governanceRole.findMany({ where: { organizationId }, include: { rules: true }, orderBy: [{ name: 'asc' }, { id: 'asc' }] }) : [],
    admins ? db.governancePosition.findMany({ where: { organizationId }, orderBy: [{ name: 'asc' }, { id: 'asc' }] }) : [],
  ])
  const page = assignments.slice(0, 100)
  const [verified, clubs, subdivisions] = await Promise.all([
    admins || (page.length && await hasLevelTwo(scope.userId)),
    db.growthClub.findMany({ where: { organizationId, id: { in: page.flatMap(({ clubId }) => clubId ? [clubId] : []) } }, select: { id: true, name: true } }),
    db.growthClubSubdivision.findMany({ where: { club: { organizationId }, id: { in: page.flatMap(({ subdivisionId }) => subdivisionId ? [subdivisionId] : []) } }, select: { id: true, name: true } }),
  ])
  const clubNames = new Map(clubs.map(({ id, name }) => [id, name]))
  const subdivisionNames = new Map(subdivisions.map(({ id, name }) => [id, name]))
  const recipientRoles = admins ? roles : page.some(row => row.userId === scope.userId && row.role?.rules.some(rule => rule.delegable))
    ? await db.governanceRole.findMany({ where: { organizationId, retiredAt: null }, include: { rules: true } }) : []
  const now = new Date()
  const assignmentsWithControls = await Promise.all(page.map(async ({ user, role, position, delegatedFrom, ...row }) => {
    const retired = role?.retiredAt || position?.retiredAt || delegatedFrom?.revokedAt || delegatedFrom?.role?.retiredAt
      || (delegatedFrom?.expiresAt && delegatedFrom.expiresAt <= now)
    const state = row.revokedAt || retired ? 'revoked' : row.expiresAt && row.expiresAt <= now ? 'expired' : row.startsAt > now ? 'scheduled' : 'active'
    const candidate = verified && state === 'active' && row.userId === scope.userId && !row.delegatedFromId
      && role?.rules.some((rule) => rule.effect === 'ALLOW' && rule.delegable)
    const source = candidate ? await getDelegationSource(db, organizationId, scope.userId, row.id, now) : []
    const path = source[0]?.scope
    const recipients = path ? recipientRoles.flatMap(item => {
      if (item.retiredAt) return []
      const parsed = z.array(scopedRule).min(1).safeParse(item.rules.map(({ action, resource, effect, delegable }) => ({ action, resource, effect, delegable })))
      if (!parsed.success || !validRuleScope(parsed.data, row)) return []
      try {
        checkRoleCeiling(parsed.data, scope, path, now, row.expiresAt, now, source)
        return [{ id: item.id, name: item.name }]
      } catch (error) {
        if (error instanceof GovernanceError) return []
        throw error
      }
    }) : []
    return {
      ...row, role: role && { id: role.id, name: role.name, retiredAt: role.retiredAt }, position, state,
      userName: user.name, clubName: row.clubId ? clubNames.get(row.clubId) : undefined,
      subdivisionName: row.subdivisionId ? subdivisionNames.get(row.subdivisionId) : undefined,
      canRevoke: Boolean(verified && !row.revokedAt && (admins || (row.delegatedFromId && row.assignedById === scope.userId))),
      recipients, canDelegate: recipients.length > 0,
    }
  }))
  return { canManage: admins, assignments: assignmentsWithControls, nextOffset: assignments.length > 100 ? offset + 100 : null, roles, positions }
}

type Change = z.infer<typeof scopedChange>
type Assignment = Extract<Change, { action: 'assign' }>

function checkRoleCeiling(rulesToGrant: readonly ScopedRule[], scope: ClubScope, path: Scope, startsAt: Date, expiresAt: Date | null, at: Date, source?: Grant[]) {
  const requested: Grant[] = rulesToGrant.filter(({ effect }) => effect === 'ALLOW').map(({ action, resource }) => ({
    action, resource, effect: 'allow', scope: path, startsAt, expiresAt,
  }))
  // The organization management permission permits delegation only of capabilities the administrator holds.
  const grants = source ? [...source, ...scope.actor.grants.filter(({ effect }) => effect === 'deny')]
    : [...scope.actor.grants, ...requested.map(({ resource }): Grant => ({ action: 'delegate', resource, scope: organizationScope(scope.organizationId), effect: 'allow' }))]
  if ((source && rulesToGrant.some(({ effect, delegable }) => effect === 'DENY' || delegable))
    || (requested.length > 0 && !permitsDelegation(scope.userId, grants, requested, at))) throw new GovernanceError('FORBIDDEN')
}

async function assign(tx: Prisma.TransactionClient, actor: ClubScope, input: Assignment, admins: boolean) {
  const { organizationId } = actor
  const { userId, roleId, positionId, clubId, subdivisionId, delegatedFromId } = input
  if (userId === actor.userId) throw new GovernanceError('SELF_ACTION')
  if (!admins && !delegatedFromId) throw new GovernanceError('FORBIDDEN')
  const now = new Date()
  const startsAt = input.startsAt ?? now
  let expiresAt = input.expiresAt
  if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(expiresAt.getTime()) || expiresAt <= startsAt || expiresAt <= now) {
    throw new GovernanceError('INVALID_SCOPE_WINDOW')
  }
  const [resolve, role, position, source] = await Promise.all([
    resolveScopeTargets(organizationId, [input], tx),
    roleId ? tx.governanceRole.findFirst({ where: { id: roleId, organizationId, retiredAt: null }, select: {
      rules: { select: { action: true, resource: true, effect: true, delegable: true } },
    } }) : null,
    positionId ? tx.governancePosition.findFirst({ where: { id: positionId, organizationId, retiredAt: null }, select: { id: true } }) : null,
    delegatedFromId ? getDelegationSource(tx, organizationId, actor.userId, delegatedFromId, now) : undefined,
  ])
  if (source && !source.length) throw new GovernanceError('FORBIDDEN')
  if (source) {
    const sourceExpiry = source.reduce((latest, grant) => {
      const expiry = grant.expiresAt?.getTime() ?? Infinity
      return Math.min(latest, expiry)
    }, Infinity)
    if (Number.isFinite(sourceExpiry) && expiresAt.getTime() > sourceExpiry) expiresAt = new Date(sourceExpiry)
  }
  const targetScope = resolve(input)
  if ((!role && !position) || !targetScope) throw new GovernanceError('SCOPE_NOT_FOUND')
  if (role) {
    const parsed = z.array(scopedRule).min(1).safeParse(role.rules)
    if (!parsed.success || !validRuleScope(parsed.data, input)) throw new GovernanceError('INVALID_SCOPE_WINDOW')
    checkRoleCeiling(parsed.data, actor, targetScope, startsAt, expiresAt, now, source)
  }
  const membership = await tx.organizationMembership.findFirst({ where: { organizationId, userId, active: true, user: { isActive: true } }, select: { id: true } })
  if (!membership) throw new GovernanceError('SCOPE_NOT_FOUND')
  if (roleId) await requireVerifiedTarget(tx, userId)
  const overlap = await tx.governanceAssignment.findFirst({
    where: { organizationId, userId, roleId: roleId ?? null, positionId: positionId ?? null, clubId: clubId ?? null, subdivisionId: subdivisionId ?? null,
      revokedAt: null, ...(expiresAt && { startsAt: { lt: expiresAt } }), OR: [{ expiresAt: null }, { expiresAt: { gt: startsAt } }],
    }, select: { id: true },
  })
  if (overlap) throw new GovernanceError('ASSIGNMENT_OVERLAP')
  const assignment = await tx.governanceAssignment.create({
    data: { organizationId, userId, roleId, positionId, clubId, subdivisionId, delegatedFromId, assignedById: actor.userId, startsAt, expiresAt },
    select: assignmentSelect,
  })
  await auditFoundation(tx, actor, userId, 'SCOPED_ASSIGNMENT_CREATE', {
    id: assignment.id, roleId: roleId ?? null, positionId: positionId ?? null, clubId: clubId ?? null, subdivisionId: subdivisionId ?? null,
    delegatedFromId: delegatedFromId ?? null, startsAt: startsAt.toISOString(), expiresAt: expiresAt?.toISOString() ?? null,
  })
  return assignment
}

export async function changeScopedGovernance(initial: ClubScope, input: Change) {
  const adminOnly = input.action !== 'revoke' && !(input.action === 'assign' && input.delegatedFromId)
  if (adminOnly && !canManageScopedRoles(initial)) throw new GovernanceError('FORBIDDEN')
  if (!await hasLevelTwo(initial.userId)) throw new GovernanceError('L2_REQUIRED')
  const proof = await verifyCurrentPassword(initial.userId, 'foundation', input.reauthPassword)
  return db.$transaction(async (tx) => {
    const actor = await loadClubScope(initial.userId, initial.organizationId, tx)
    if (!actor) throw new GovernanceError('FORBIDDEN')
    const admins = canManageScopedRoles(actor)
    if (adminOnly && !admins) throw new GovernanceError('FORBIDDEN')
    if (!await hasLevelTwo(actor.userId, tx)) throw new GovernanceError('L2_REQUIRED')
    await proof.assertCurrent({ foundation: tx })
    const { organizationId, userId } = actor
    switch (input.action) {
      case 'createRole': {
        const role = await tx.governanceRole.create({ data: { organizationId, name: input.name, rules: { create: input.rules } }, include: { rules: true } })
        await auditFoundation(tx, actor, role.id, 'SCOPED_ROLE_CREATE', { name: input.name, rules: input.rules })
        return role
      }
      case 'createPosition': {
        const position = await tx.governancePosition.create({ data: { organizationId, name: input.name } })
        await auditFoundation(tx, actor, position.id, 'SCOPED_POSITION_CREATE', { name: input.name })
        return position
      }
      case 'retireRole':
      case 'retirePosition': {
        const where = { id: input.id, organizationId, retiredAt: null }
        const data = { retiredAt: new Date() }
        const role = input.action === 'retireRole'
        const result = role ? await tx.governanceRole.updateMany({ where, data }) : await tx.governancePosition.updateMany({ where, data })
        if (!result.count) throw new GovernanceError('SCOPE_NOT_FOUND')
        await auditFoundation(tx, actor, input.id, role ? 'SCOPED_ROLE_RETIRE' : 'SCOPED_POSITION_RETIRE')
        return { ok: true }
      }
      case 'replaceRole': {
        const previous = await tx.governanceAssignment.findFirst({
          where: { id: input.id, organizationId, delegatedFromId: null, revokedAt: null, role: { retiredAt: null } },
          select: { clubId: true, subdivisionId: true, userId: true, roleId: true, startsAt: true, expiresAt: true },
        })
        if (!previous || previous.roleId === input.roleId) throw new GovernanceError('SCOPE_NOT_FOUND')
        const now = new Date()
        await tx.governanceAssignment.update({ where: { id: input.id }, data: { revokedAt: now, revokedById: userId } })
        const replacement = await assign(tx, actor, {
          action: 'assign', userId: previous.userId, roleId: input.roleId, clubId: previous.clubId ?? undefined,
          subdivisionId: previous.subdivisionId ?? undefined, startsAt: previous.startsAt > now ? previous.startsAt : undefined,
          // Replacing a legacy unbounded assignment starts a bounded assignment.
          expiresAt: previous.expiresAt ?? new Date(now.getTime() + 24 * 60 * 60 * 1000),
        }, admins)
        await auditFoundation(tx, actor, previous.userId, 'SCOPED_ASSIGNMENT_REPLACE', {
          id: input.id, replacementId: replacement.id, previousRole: previous.roleId, roleId: input.roleId,
        })
        return replacement
      }
      case 'assign': return assign(tx, actor, input, admins)
      case 'revoke': {
        const assignment = await tx.governanceAssignment.findFirst({
          where: { id: input.id, organizationId, ...(!admins && { assignedById: userId, delegatedFromId: { not: null } }) },
          select: { userId: true, revokedAt: true },
        })
        if (!assignment) throw new GovernanceError('SCOPE_NOT_FOUND')
        if (!assignment.revokedAt) {
          await tx.governanceAssignment.update({ where: { id: input.id }, data: { revokedAt: new Date(), revokedById: userId } })
          await auditFoundation(tx, actor, assignment.userId, 'SCOPED_ASSIGNMENT_REVOKE', { id: input.id })
        }
        return { ok: true }
      }
    }
  }, { isolationLevel: 'Serializable' })
}
