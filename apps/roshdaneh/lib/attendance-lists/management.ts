import { z } from 'zod'
import { attendanceListAssign, attendanceListCreate, canAccessOrganization, type ClubScope } from '@/bonyad/lib/clubs/access'
import { db, type Prisma } from '@/bonyad/lib/db'
import { GovernanceError } from '@/lib/governance/errors'
import { auditFoundation, beginFoundationChange, requireVerifiedTarget } from '@/lib/governance/foundation-admin'
import { hasLevelTwo, levelTwoUserIds } from '@/lib/governance/level-two'
import { authorize } from '@/lib/governance/policy'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { activeSupervisor, listAccess, listActor, listAudit, listEdit, listExport, listManage, listRead, listSelect } from './access'
import { eligibleSupervisor, rosterSource, snapshotRule } from './roster'

export const id = z.string().min(1).max(100)
export const title = z.string().trim().min(2).max(160)
const confirm = z.unknown().optional()
const date = z.iso.datetime({ offset: true }).transform((value) => new Date(value)).refine((value) => Number.isFinite(value.getTime()))
const statusCode = z.string().regex(/^[A-Z][A-Z0-9_]{0,31}$/u)
const status = z.strictObject({ code: statusCode, label: z.string().trim().min(1).max(60), active: z.boolean() })
const allowRoster = (scope: ClubScope) => scope.levelTwoVerified && canAccessOrganization(scope, attendanceListAssign)

export const createListSchema = z.strictObject({ title, reauthPassword: confirm })
export const listChange = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('rename'), title, reauthPassword: confirm }),
  z.strictObject({ action: z.literal('archive'), reauthPassword: confirm }),
  z.strictObject({ action: z.literal('addRule'), sourceType: z.enum(['USER', 'CLUB', 'GROUP']), sourceId: id,
    effect: z.enum(['INCLUDE', 'EXCLUDE']), mode: z.enum(['STATIC', 'DYNAMIC']), reauthPassword: confirm,
  }).refine((value) => value.sourceType !== 'USER' || value.mode === 'STATIC'),
  z.strictObject({ action: z.literal('revokeRule'), id, reauthPassword: confirm }),
  z.strictObject({ action: z.literal('setSupervisor'), contact: z.string().trim().min(1).max(200), access: z.enum(['VIEW', 'EDIT', 'EXPORT', 'MANAGE']),
    expiresAt: date.nullable().optional(), reauthPassword: confirm }),
  z.strictObject({ action: z.literal('revokeSupervisor'), userId: id, reauthPassword: confirm }),
  z.strictObject({ action: z.literal('setStatus'), status, reauthPassword: confirm }),
])

const defaults = [
  { code: 'PRESENT', label: 'حاضر' }, { code: 'ABSENT', label: 'غایب' },
  { code: 'LATE', label: 'با تأخیر' }, { code: 'EXCUSED', label: 'موجه' },
].map((item, position) => ({ ...item, position }))

export async function listDirectory(scope: ClubScope) {
  const canCreate = scope.levelTwoVerified && canAccessOrganization(scope, attendanceListCreate)
  if (!await hasLevelTwo(scope.userId)) return { canCreate: false, lists: [] }
  const active = activeSupervisor(scope.userId, new Date())
  const rows = await db.attendanceList.findMany({
    where: { organizationId: scope.organizationId, organization: { active: true }, supervisors: { some: active } },
    select: { ...listSelect, supervisors: { where: active, select: { access: true, expiresAt: true } } },
    orderBy: [{ archivedAt: { sort: 'asc', nulls: 'first' } }, { title: 'asc' }, { id: 'asc' }],
  })
  const lists = rows.flatMap(({ supervisors, ...list }) => {
    const { actor, path } = listActor(scope, list, supervisors[0])
    return authorize(actor, listRead, path).allowed ? [list] : []
  })
  return { canCreate, lists }
}

export async function createList(scope: ClubScope, input: z.infer<typeof createListSchema>) {
  const confirm = await beginFoundationChange(scope.userId, scope.organizationId, input.reauthPassword, attendanceListCreate)
  return db.$transaction(async (tx) => {
    const actor = await confirm(tx)
    const list = await tx.attendanceList.create({
      data: { organizationId: actor.organizationId, title: input.title, createdById: actor.userId,
        supervisors: { create: { userId: actor.userId, access: 'MANAGE', grantedById: actor.userId } }, statuses: { create: defaults },
      }, select: listSelect,
    })
    await auditFoundation(tx, { userId: actor.userId, organizationId: list.id }, list.id, 'ATTENDANCE_LIST_CREATE', { organizationId: actor.organizationId, title: input.title })
    return list
  }, { isolationLevel: 'Serializable' })
}

const supervisorSelect = { userId: true, access: true, grantedById: true, grantedAt: true, expiresAt: true } as const

export async function listDetail(identity: ClubScope, listId: string, offset: number, auditOffset?: number) {
  const { scope, list, actor, path } = await listAccess(db, identity, listId, 'view')
  const canManage = authorize(actor, listManage, path).allowed
  const canAudit = authorize(actor, listAudit, path).allowed
  if (auditOffset !== undefined && !canAudit) throw new GovernanceError('FORBIDDEN')
  const [statuses, sessions, rules, supervisors, audit] = await Promise.all([
    db.attendanceListStatus.findMany({ where: { listId, ...(!canManage && { active: true }) }, orderBy: [{ position: 'asc' }, { code: 'asc' }] }),
    db.attendanceListSession.findMany({ where: { listId }, orderBy: [{ sessionDate: 'desc' }, { id: 'desc' }], skip: offset, take: 51,
      select: { id: true, title: true, sessionDate: true, version: true, archivedAt: true, createdById: true, _count: { select: { records: true } } },
    }),
    canManage ? db.attendanceListRule.findMany({ where: { listId, revokedAt: null }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true, sourceType: true, sourceName: true, effect: true, mode: true },
    }) : [],
    canManage ? db.attendanceListSupervisor.findMany({ where: { listId, revokedAt: null }, orderBy: [{ grantedAt: 'asc' }, { id: 'asc' }], select: supervisorSelect }) : [],
    auditOffset !== undefined ? db.governanceAudit.findMany({ where: { scopeId: listId, action: { startsWith: 'ATTENDANCE_LIST_' } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: auditOffset, take: 101, select: { id: true, actorId: true, targetId: true, action: true, details: true, createdAt: true },
    }) : [],
  ])
  const people = [...new Set([...supervisors.map(({ userId }) => userId), ...audit.map(({ actorId }) => actorId)])]
  const names = people.length ? await db.user.findMany({ where: { id: { in: people } }, select: { id: true, name: true } }) : []
  const byId = new Map(names.map(({ id, name }) => [id, name]))
  return { list, userId: scope.userId, canManage, canAudit, canAssign: authorize(actor, attendanceListAssign, path).allowed, canConfigureRoster: canManage && allowRoster(scope),
    canEdit: authorize(actor, listEdit, path).allowed, canExport: authorize(actor, listExport, path).allowed, statuses,
    rules, supervisors: supervisors.map((item) => ({ ...item, name: byId.get(item.userId) ?? null })),
    sessions: sessions.slice(0, 50), nextOffset: sessions.length > 50 ? offset + 50 : null,
    audit: audit.slice(0, 100).map((event) => ({ ...event, actorName: byId.get(event.actorId) ?? null })), nextAuditOffset: audit.length > 100 && auditOffset !== undefined ? auditOffset + 100 : null,
  }
}

async function preserveManager(tx: Prisma.TransactionClient, scope: ClubScope, listId: string, userId: string) {
  const candidates = await tx.attendanceListSupervisor.findMany({
    where: { listId, access: 'MANAGE', revokedAt: null, expiresAt: null, userId: { not: userId } }, select: { userId: true },
  })
  const activePeople = candidates.length ? await tx.user.findMany({
    where: { id: { in: candidates.map((candidate) => candidate.userId) }, isActive: true,
      OR: [{ role: 'SUPER_ADMIN' }, { memberships: { some: { organizationId: scope.organizationId, active: true } } }] },
    select: { id: true },
  }) : []
  if (!(await levelTwoUserIds(activePeople.map((member) => member.id), tx)).size) throw new GovernanceError('ATTENDANCE_LIST_LAST_MANAGER')
}

export async function changeList(identity: ClubScope, listId: string, input: z.infer<typeof listChange>) {
  const action = input.action === 'setSupervisor' || input.action === 'revokeSupervisor' ? 'assign' : 'manage'
  await listAccess(db, identity, listId, action)
  const proof = await verifyCurrentPassword(identity.userId, 'foundation', input.reauthPassword)
  return db.$transaction(async (tx) => {
    const { scope, list } = await listAccess(tx, identity, listId, action)
    await proof.assertCurrent({ foundation: tx })
    if (list.archivedAt && action !== 'assign' && input.action !== 'archive') throw new GovernanceError('ATTENDANCE_LIST_ARCHIVED')
    const actor = { userId: scope.userId, organizationId: listId }
    const audit = (target: string, event: string, details?: Prisma.InputJsonValue) => auditFoundation(tx, actor, target, `ATTENDANCE_LIST_${event}`, details)
    const now = new Date()
    switch (input.action) {
      case 'rename': {
        if (input.title === list.title) break
        await tx.attendanceList.update({ where: { id: listId }, data: { title: input.title } })
        await audit(listId, 'RENAME', { from: list.title, to: input.title })
        break
      }
      case 'archive': {
        if (list.archivedAt) break
        await tx.attendanceList.update({ where: { id: listId }, data: { archivedAt: now } })
        await audit(listId, 'ARCHIVE')
        break
      }
      case 'addRule': {
        if (!allowRoster(scope)) throw new GovernanceError('FORBIDDEN')
        const source = await rosterSource(tx, scope.organizationId, input.sourceType, input.sourceId)
        const snapshotUserIds = input.mode === 'STATIC' ? await snapshotRule(tx, scope.organizationId, input.sourceType, input.sourceId) : []
        const existing = await tx.attendanceListRule.findFirst({ where: { listId, sourceType: input.sourceType, sourceId: input.sourceId, effect: input.effect, revokedAt: null }, select: { id: true } })
        if (existing) throw new GovernanceError('ATTENDANCE_LIST_CONFLICT')
        const rule = await tx.attendanceListRule.create({ data: { listId, sourceType: input.sourceType, sourceId: input.sourceId,
          sourceName: source.name, effect: input.effect, mode: input.mode, snapshotUserIds, createdById: scope.userId }, select: { id: true } })
        await audit(rule.id, 'RULE_ADD', { sourceType: input.sourceType, sourceId: input.sourceId, effect: input.effect, mode: input.mode, snapshotCount: snapshotUserIds.length })
        break
      }
      case 'revokeRule': {
        if (!allowRoster(scope)) throw new GovernanceError('FORBIDDEN')
        const result = await tx.attendanceListRule.updateMany({ where: { listId, id: input.id, revokedAt: null }, data: { revokedAt: now, revokedById: scope.userId } })
        if (!result.count) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
        await audit(input.id, 'RULE_REVOKE')
        break
      }
      case 'setSupervisor':
      case 'revokeSupervisor': {
        const next = input.action === 'setSupervisor' ? input : null
        const person = next ? await eligibleSupervisor(tx, scope.organizationId, next.contact) : null
        const userId = input.action === 'revokeSupervisor' ? input.userId : person?.id
        if (!userId) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
        if (userId === scope.userId) throw new GovernanceError('SELF_ACTION')
        if (next) await requireVerifiedTarget(tx, userId)
        if (next?.expiresAt && next.expiresAt <= now) throw new GovernanceError('INVALID_SCOPE_WINDOW')
        const previous = await tx.attendanceListSupervisor.findFirst({ where: { listId, userId, revokedAt: null }, select: { id: true, access: true, expiresAt: true } })
        if (!next && !previous) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
        if (next && previous?.access === next.access && (previous.expiresAt?.getTime() ?? null) === (next.expiresAt?.getTime() ?? null)) break
        if (previous?.access === 'MANAGE' && !previous.expiresAt && (next?.access !== 'MANAGE' || next.expiresAt)) {
          await preserveManager(tx, scope, listId, userId)
        }
        if (previous) await tx.attendanceListSupervisor.update({ where: { id: previous.id }, data: { revokedAt: now, revokedById: scope.userId } })
        if (next) await tx.attendanceListSupervisor.create({ data: { listId, userId, access: next.access, expiresAt: next.expiresAt, grantedById: scope.userId, grantedAt: now } })
        await audit(userId, next ? 'SUPERVISOR_SET' : 'SUPERVISOR_REVOKE', { from: previous?.access ?? null, to: next?.access ?? null,
          expiresAt: next?.expiresAt?.toISOString() ?? null })
        break
      }
      case 'setStatus': {
        const { code, ...fields } = input.status
        const where = { listId_code: { listId, code } }
        const previous = await tx.attendanceListStatus.findUnique({ where })
        if (!fields.active && previous?.active && await tx.attendanceListStatus.count({ where: { listId, active: true } }) === 1) {
          throw new GovernanceError('ATTENDANCE_LIST_INVALID_STATUS')
        }
        const last = previous ? null : await tx.attendanceListStatus.findFirst({ where: { listId }, orderBy: { position: 'desc' }, select: { position: true } })
        await tx.attendanceListStatus.upsert({ where, update: fields, create: { ...input.status, listId, position: (last?.position ?? -1) + 1 } })
        await audit(listId, 'STATUS_SET', { previous, current: input.status })
        break
      }
    }
    return { ok: true }
  }, { isolationLevel: 'Serializable' })
}
