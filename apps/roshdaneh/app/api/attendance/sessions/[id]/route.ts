import { canAccessClub, getClubScope, loadClubScope, type ClubScope } from '@/bonyad/lib/clubs/access'
import { db, type Prisma } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { recordAttendanceAudit } from '@/lib/attendance-audit'
import type { AuditChange } from '@/lib/attendance-audit-format'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'

const clock = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/u)
const recordSchema = z.object({
  membershipId: z.string().min(1).max(100),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  lateMinutes: z.number().int().min(1).max(480).nullable().optional(),
  arrivalTime: clock.optional(),
  note: z.string().trim().max(300).optional(),
})

const patchSchema = z.object({
  title: z.string().trim().min(2).max(160).optional(), sessionDate: z.iso.date().optional(), startTime: clock.optional(),
  version: z.number().int().positive(),
  records: z.array(recordSchema).min(1).max(500).refine((items) => new Set(items.map(({ membershipId }) => membershipId)).size === items.length).optional(),
})
const resultSelect = { id: true, title: true, sessionDate: true, version: true } as const
const headers = { 'Cache-Control': 'private, no-store' }

async function authorizedSession(tx: Prisma.TransactionClient, identity: ClubScope, id: string, action: 'edit' | 'delete') {
  const session = await tx.growthClubAttendanceSession.findFirst({
    where: { id, organizationId: identity.organizationId, archivedAt: null },
    select: { ...resultSelect, clubId: true, organizationId: true, startTime: true,
      records: { select: { membershipId: true, status: true, lateMinutes: true, arrivalTime: true, note: true, membership: { select: { user: { select: { name: true } } } } } } },
  })
  if (!session) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
  const scope = await loadClubScope(identity.userId, identity.organizationId, tx, session.clubId)
  if (!scope || !canAccessClub(scope, session.clubId, { action, resource: 'attendance' })) throw new GovernanceError('FORBIDDEN')
  return session
}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403, headers })
  const { id } = await params
  const parsed = patchSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات حضور و غیاب معتبر نیست.' }, { status: 422, headers })
  const value = parsed.data
  try {
    return await db.$transaction(async (tx) => {
      const session = await authorizedSession(tx, scope, id, 'edit')
      if (value.version !== session.version) return NextResponse.json({ error: 'جلسه تغییر کرده است. صفحه را تازه‌سازی کنید.', conflict: true, serverSession: session }, { status: 409, headers })
      const changes: AuditChange[] = []
      for (const [field, from, to] of [
        ['title', session.title, value.title], ['sessionDate', session.sessionDate.toISOString().slice(0, 10), value.sessionDate],
        ['startTime', session.startTime ?? '', value.startTime],
      ] as const) {
        if (to !== undefined && from !== to) changes.push({ field, from, to })
      }
      const previous = new Map(session.records.map((record) => [record.membershipId, record]))
      const additions = value.records?.filter(({ membershipId }) => !previous.has(membershipId)).map(({ membershipId }) => membershipId) ?? []
      const eligible = additions.length ? await tx.growthClubMember.findMany({ where: { id: { in: additions }, clubId: session.clubId, status: 'ACTIVE' },
        select: { id: true, user: { select: { name: true } } } }) : []
      if (eligible.length !== additions.length) return NextResponse.json({ error: 'عضو در فهرست این جلسه یا باشگاه نیست.' }, { status: 409, headers })
      const updated = await tx.growthClubAttendanceSession.updateMany({ where: { id, version: value.version, archivedAt: null }, data: {
        title: value.title, startTime: value.startTime, ...(value.sessionDate && { sessionDate: new Date(`${value.sessionDate}T00:00:00Z`) }), version: { increment: 1 },
      } })
      if (!updated.count) throw new GovernanceError('ATTENDANCE_LIST_CONFLICT')
      const start = value.startTime ?? session.startTime
      const names = new Map(eligible.map(({ id, user }) => [id, user.name]))
      for (const record of value.records ?? []) {
        const was = previous.get(record.membershipId)
        const arrival = record.status === 'LATE' ? record.arrivalTime ?? null : null
        const delay = arrival && start ? minutes(arrival) - minutes(start) : 0
        const fields = { status: record.status, arrivalTime: arrival, lateMinutes: record.status === 'LATE' ? (delay > 0 ? delay : record.lateMinutes ?? null) : null, note: record.note || null }
        const userName = was?.membership.user.name ?? names.get(record.membershipId)
        for (const field of ['status', 'arrivalTime', 'lateMinutes', 'note'] as const) {
          const from = String(was?.[field] ?? '')
          const to = String(fields[field] ?? '')
          if (from !== to) changes.push({ field, userName, from, to })
        }
        await tx.growthClubAttendanceRecord.upsert({ where: { sessionId_membershipId: { sessionId: id, membershipId: record.membershipId } },
          update: fields, create: { sessionId: id, membershipId: record.membershipId, ...fields } })
      }
      await recordAttendanceAudit(tx, { organizationId: session.organizationId, clubId: session.clubId, sessionId: id, actorId: scope.userId, action: 'UPDATE', details: { title: session.title, changes } })
      return NextResponse.json({ session: await tx.growthClubAttendanceSession.findUniqueOrThrow({ where: { id }, select: resultSelect }) }, { headers })
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return NextResponse.json({ error: 'جلسه‌ای با همین عنوان و تاریخ ثبت شده است.' }, { status: 409, headers })
    return governanceResponse(error) ?? NextResponse.json({ error: 'ویرایش جلسه انجام نشد.' }, { status: 500, headers })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403, headers })
  const { id } = await params
  try {
    await db.$transaction(async (tx) => {
      const session = await authorizedSession(tx, scope, id, 'delete')
      await tx.growthClubAttendanceSession.update({ where: { id }, data: { archivedAt: new Date(), version: { increment: 1 } } })
      await recordAttendanceAudit(tx, { organizationId: session.organizationId, clubId: session.clubId, sessionId: id, actorId: scope.userId, action: 'ARCHIVE' })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ ok: true }, { headers })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'بایگانی جلسه انجام نشد.' }, { status: 500, headers })
  }
}
