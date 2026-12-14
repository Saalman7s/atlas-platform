import { z } from 'zod'
import { db, type Prisma } from '@/bonyad/lib/db'
import { type ClubScope } from '@/bonyad/lib/clubs/access'
import { csvEscape } from '@/lib/attendance-csv'
import { GovernanceError } from '@/lib/governance/errors'
import { auditFoundation } from '@/lib/governance/foundation-admin'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { listAccess } from './access'
import { id, title } from './management'
import { currentRoster } from './roster'

export const createSessionSchema = z.strictObject({ title, sessionDate: z.iso.date() })
const mark = z.strictObject({ userId: id, statusCode: z.string().regex(/^[A-Z][A-Z0-9_]{0,31}$/u).nullable(), note: z.string().trim().max(300).nullable() })
export const sessionChange = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('mark'), version: z.number().int().positive(), records: z.array(mark).min(1).max(500)
    .refine((rows) => new Set(rows.map(({ userId }) => userId)).size === rows.length) }),
  z.strictObject({ action: z.literal('archive'), version: z.number().int().positive(), reauthPassword: z.unknown().optional() }),
])

const sessionSelect = { id: true, title: true, sessionDate: true, createdAt: true, createdById: true, version: true, archivedAt: true } as const
const recordSelect = { userId: true, name: true, statusCode: true, statusLabel: true, note: true, markedById: true, markedAt: true } as const

export async function createSession(identity: ClubScope, listId: string, input: z.infer<typeof createSessionSchema>) {
  return db.$transaction(async (tx) => {
    const { scope, list } = await listAccess(tx, identity, listId, 'edit')
    if (list.archivedAt) throw new GovernanceError('ATTENDANCE_LIST_ARCHIVED')
    const rules = await tx.attendanceListRule.findMany({ where: { listId, revokedAt: null } })
    const members = await currentRoster(tx, list.organizationId, rules)
    if (!members.length) throw new GovernanceError('ATTENDANCE_LIST_EMPTY')
    const session = await tx.attendanceListSession.create({
      data: { listId, title: input.title, sessionDate: new Date(`${input.sessionDate}T00:00:00.000Z`), createdById: scope.userId,
        records: { createMany: { data: members.map(({ id: userId, name }) => ({ userId, name })) } } }, select: sessionSelect,
    })
    await auditFoundation(tx, { userId: scope.userId, organizationId: listId }, session.id, 'ATTENDANCE_LIST_SESSION_CREATE', { count: members.length })
    return session
  }, { isolationLevel: 'Serializable' })
}

export async function readSession(identity: ClubScope, listId: string, sessionId: string, offset: number) {
  await listAccess(db, identity, listId, 'view')
  const session = await db.attendanceListSession.findUnique({
    where: { listId_id: { listId, id: sessionId } },
    select: { ...sessionSelect, records: { select: recordSelect, orderBy: [{ name: 'asc' }, { userId: 'asc' }], skip: offset, take: 101 } },
  })
  if (!session) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
  const records = session.records.slice(0, 100)
  const people = [...new Set([session.createdById, ...records.flatMap(({ markedById }) => markedById ? [markedById] : [])])]
  const accounts = await db.user.findMany({ where: { id: { in: people } }, select: { id: true, name: true } })
  const names = new Map(accounts.map(({ id, name }) => [id, name]))
  return { ...session, createdByName: names.get(session.createdById) ?? null,
    records: records.map((record) => ({ ...record, markedByName: record.markedById ? names.get(record.markedById) ?? null : null })),
    nextOffset: session.records.length > 100 ? offset + 100 : null,
  }
}

export async function exportSession(identity: ClubScope, listId: string, sessionId: string, password: unknown) {
  await listAccess(db, identity, listId, 'export')
  const proof = await verifyCurrentPassword(identity.userId, 'foundation', password)
  const session = await db.$transaction(async (tx) => {
    await listAccess(tx, identity, listId, 'export')
    await proof.assertCurrent({ foundation: tx })
    return tx.attendanceListSession.findUnique({ where: { listId_id: { listId, id: sessionId } },
      select: { title: true, sessionDate: true, records: { select: recordSelect, orderBy: [{ name: 'asc' }, { userId: 'asc' }] } },
    })
  }, { isolationLevel: 'RepeatableRead' })
  if (!session) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
  const date = session.sessionDate.toISOString().slice(0, 10)
  const rows = session.records.map((record) => [date, session.title, record.name, record.statusLabel, record.note].map(csvEscape).join(','))
  return `\uFEFFتاریخ,جلسه,نام,وضعیت,یادداشت\r\n${rows.join('\r\n')}\r\n`
}

export async function changeSession(identity: ClubScope, listId: string, sessionId: string, input: z.infer<typeof sessionChange>) {
  const action = input.action === 'archive' ? 'manage' : 'edit'
  const proof = input.action === 'archive' ? await (async () => {
    await listAccess(db, identity, listId, action)
    return verifyCurrentPassword(identity.userId, 'foundation', input.reauthPassword)
  })() : undefined
  const { session, newlyAbsent } = await db.$transaction(async (tx) => {
    const { scope, list } = await listAccess(tx, identity, listId, action)
    await proof?.assertCurrent({ foundation: tx })
    const where = { listId, id: sessionId, archivedAt: null, version: input.version }
    const session = await tx.attendanceListSession.findUnique({ where: { listId_id: { listId, id: sessionId } }, select: sessionSelect })
    if (!session) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
    if (list.archivedAt || session.archivedAt) throw new GovernanceError('ATTENDANCE_LIST_ARCHIVED')
    if (session.version !== input.version) throw new GovernanceError('ATTENDANCE_LIST_CONFLICT')
    const auditActor = { userId: scope.userId, organizationId: listId }
    const now = new Date()
    if (input.action === 'archive') {
      const updated = await tx.attendanceListSession.updateMany({ where, data: { archivedAt: now, version: { increment: 1 } } })
      if (!updated.count) throw new GovernanceError('ATTENDANCE_LIST_CONFLICT')
      await auditFoundation(tx, auditActor, sessionId, 'ATTENDANCE_LIST_SESSION_ARCHIVE')
      return { session: { ...session, archivedAt: now, version: session.version + 1 }, newlyAbsent: [] }
    }

    const [existing, statuses] = await Promise.all([
      tx.attendanceListRecord.findMany({ where: { listId, sessionId, userId: { in: input.records.map(({ userId }) => userId) } }, select: recordSelect }),
      tx.attendanceListStatus.findMany({ where: { listId, active: true }, select: { code: true, label: true } }),
    ])
    if (existing.length !== input.records.length) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
    const byId = new Map(existing.map((record) => [record.userId, record]))
    const labels = new Map(statuses.map(({ code, label }) => [code, label]))
    const changes = input.records.flatMap(({ userId, statusCode, note }) => {
      const before = byId.get(userId)!
      const statusLabel = statusCode === before.statusCode ? before.statusLabel : statusCode ? labels.get(statusCode) : null
      if (statusLabel === undefined) throw new GovernanceError('ATTENDANCE_LIST_INVALID_STATUS')
      if (statusCode === before.statusCode && (note || null) === before.note) return []
      return [{ userId, before, after: { statusCode, statusLabel, note: note || null, markedById: scope.userId, markedAt: now } }]
    })
    if (!changes.length) return { session, newlyAbsent: [] }
    const updated = await tx.attendanceListSession.updateMany({ where, data: { version: { increment: 1 } } })
    if (!updated.count) throw new GovernanceError('ATTENDANCE_LIST_CONFLICT')
    for (const { userId, after } of changes) await tx.attendanceListRecord.update({ where: { listId_sessionId_userId: { listId, sessionId, userId } }, data: after })
    const history: Prisma.InputJsonValue = changes.map(({ userId, before, after }) => ({
      userId, previous: { ...before, markedAt: before.markedAt?.toISOString() ?? null }, current: { ...after, markedAt: now.toISOString() },
    }))
    await auditFoundation(tx, auditActor, sessionId, 'ATTENDANCE_LIST_SESSION_MARK', { version: session.version + 1, changes: history })
    return {
      session: { ...session, version: session.version + 1 },
      newlyAbsent: changes.filter(({ before, after }) => before.statusCode !== 'ABSENT' && after.statusCode === 'ABSENT').map(({ userId }) => userId),
    }
  }, { isolationLevel: 'Serializable' })
  if (newlyAbsent.length) {
    try {
      const { publishGuardianNotice } = await import('@/lib/governance/notifications')
      await publishGuardianNotice(identity.organizationId, newlyAbsent, 'absence', `${session.id}:${session.version}`)
    } catch (error) {
      console.error('[attendance-list] guardian notification failed', error instanceof Error ? error.name : 'unknown')
    }
  }
  return session
}
