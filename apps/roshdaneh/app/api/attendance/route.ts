import { attendanceView, canAccessClub, canAccessOrganization, clubAccessWhere, clubCreate, getClubScope, loadClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { recordAttendanceAudit } from '@/lib/attendance-audit'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'
import { findIdempotentResponse, readIdempotencyKey, replayResponse, saveIdempotentResponse } from '@/lib/idempotency'

const recordSchema = z.object({
  membershipId: z.string().min(1).max(100),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED']),
  lateMinutes: z.number().int().min(1).max(480).nullable().optional(),
  arrivalTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  note: z.string().trim().max(300).optional(),
}).refine((value) => value.status === 'LATE' ? Boolean(value.lateMinutes || value.arrivalTime) : (value.lateMinutes == null && value.arrivalTime == null), {
  message: 'برای تأخیر، دقیقه یا زمان ورود را ثبت کنید؛ برای وضعیت‌های دیگر مقدار تأخیر لازم نیست.',
})

const sessionSchema = z.object({
  clubId: z.string().min(1).max(100),
  title: z.string().trim().min(2).max(160),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  records: z.array(recordSchema).min(1).max(500),
}).refine((value) => new Set(value.records.map((record) => record.membershipId)).size === value.records.length, {
  message: 'هر عضو فقط یک‌بار می‌تواند در این جلسه ثبت شود.',
})

export async function GET(request: Request) {
  const scope = await getClubScope(request)
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const clubRows = await db.growthClub.findMany({
    where: {
      ...clubAccessWhere(scope, attendanceView),
    },
    orderBy: { name: 'asc' },
    select: {
      id: true, name: true, lateThresholdMinutes: true,
      members: {
        where: { status: 'ACTIVE' }, orderBy: { joinedAt: 'asc' },
        select: { id: true, role: true, user: { select: { id: true, name: true } } },
      },
    },
  })
  const canCreateClub = canAccessOrganization(scope, clubCreate)
  const clubs = clubRows.map((club) => ({
    ...club,
    canAssignMemberRoles: canCreateClub || club.members.some((member) => member.role === 'OWNER' && member.user.id === scope.userId),
  }))
  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { organizationId: scope.organizationId, clubId: { in: clubs.map((club) => club.id) }, archivedAt: null },
    orderBy: [{ sessionDate: 'desc' }, { createdAt: 'desc' }], take: 100,
    select: {
      id: true, clubId: true, title: true, sessionDate: true, version: true, createdAt: true,
      club: { select: { name: true } },
      createdBy: { select: { id: true, name: true } },
      records: { select: { id: true, membershipId: true, status: true, lateMinutes: true, note: true, membership: { select: { user: { select: { name: true } } } } } },
    },
  })
  return NextResponse.json({ clubs, sessions, canCreateClub }, { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request: Request) {
  const scope = await getClubScope(request)
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const idempotency = readIdempotencyKey(request)
  if (idempotency.error) return NextResponse.json({ error: idempotency.error }, { status: 400 })
  const replay = await findIdempotentResponse('attendance.create', scope.userId, idempotency.key)
  if (replay) return replayResponse(replay)
  const parsed = sessionSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات حضور و غیاب معتبر نیست.' }, { status: 422 })
  const value = parsed.data
  const date = new Date(`${value.sessionDate}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value.sessionDate) {
    return NextResponse.json({ error: 'تاریخ جلسه معتبر نیست.' }, { status: 422 })
  }

  const club = await db.growthClub.findFirst({ where: { id: value.clubId, organizationId: scope.organizationId }, select: { id: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  if (!canAccessClub(scope, club.id, { action: 'create', resource: 'attendance' })) {
    return NextResponse.json({ error: 'فقط مدیر یا مالک باشگاه می‌تواند حضور و غیاب ثبت کند.' }, { status: 403 })
  }

  const toMinutes = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
  const computedRecords = value.records.map((record) => {
    let lateMinutes = record.status === 'LATE' ? (record.lateMinutes ?? null) : null
    if (record.status === 'LATE' && record.arrivalTime && value.startTime) {
      const diff = toMinutes(record.arrivalTime) - toMinutes(value.startTime)
      if (diff > 0) lateMinutes = diff
    }
    return { membershipId: record.membershipId, status: record.status, lateMinutes, arrivalTime: record.status === 'LATE' ? (record.arrivalTime ?? null) : null, note: record.note || null }
  })

  try {
    const { session, roster } = await db.$transaction(async (tx) => {
      const current = await loadClubScope(scope.userId, scope.organizationId, tx, club.id)
      if (!current || !canAccessClub(current, club.id, { action: 'create', resource: 'attendance' })) throw new GovernanceError('FORBIDDEN')
      const roster = await tx.growthClubMember.findMany({ where: { clubId: club.id, status: 'ACTIVE' }, select: { id: true, user: { select: { id: true } } } })
      const allowed = new Set(roster.map((member) => member.id))
      if (roster.length !== value.records.length || value.records.some((record) => !allowed.has(record.membershipId))) {
        throw new GovernanceError('ATTENDANCE_LIST_CONFLICT')
      }
      const session = await tx.growthClubAttendanceSession.create({
        data: { organizationId: scope.organizationId, clubId: club.id, createdById: scope.userId, title: value.title,
          sessionDate: date, startTime: value.startTime ?? null, records: { create: computedRecords } },
        select: { id: true, title: true, sessionDate: true, version: true },
      })
      await recordAttendanceAudit(tx, { organizationId: scope.organizationId, clubId: club.id, sessionId: session.id, actorId: scope.userId,
        action: 'CREATE', details: { title: value.title, sessionDate: value.sessionDate,
          counts: value.records.reduce<Record<string, number>>((acc, record) => { acc[record.status] = (acc[record.status] ?? 0) + 1; return acc }, {}) },
      })
      await saveIdempotentResponse(tx, {
        scope: 'attendance.create', userId: scope.userId, key: idempotency.key, statusCode: 201, response: { session },
      })
      return { session, roster }
    }, { isolationLevel: 'Serializable' })

    const { publishGovernanceNotice, publishGuardianNotice } = await import('@/lib/governance/notifications')
    const absentMembershipIds = new Set(value.records.filter((record) => record.status === 'ABSENT').map((record) => record.membershipId))
    const absentUserIds = roster.filter((member) => absentMembershipIds.has(member.id)).map((member) => member.user.id)
    await Promise.allSettled([
      (async () => {
        const { db: socialDb } = await import('@/lib/db')
        const { attendanceRecipientsOf } = await import('@/lib/attendance-bot')
        const account = await socialDb.user.findUnique({ where: { id: scope.userId }, select: { profileData: true } })
        const configured = attendanceRecipientsOf(account?.profileData)
        if (!configured.length) return
        const recent = absentMembershipIds.size ? await db.growthClubAttendanceSession.findMany({
          where: { clubId: club.id, organizationId: scope.organizationId, archivedAt: null },
          orderBy: [{ sessionDate: 'desc' }, { createdAt: 'desc' }], take: 3,
          select: { records: { where: { membershipId: { in: [...absentMembershipIds] }, status: 'ABSENT' }, select: { membershipId: true } } },
        }) : []
        const repeated = recent.length === 3 && [...absentMembershipIds].some((id) =>
          recent.every(({ records }) => records.some(({ membershipId }) => membershipId === id)))
        await publishGovernanceNotice(configured, {
          kind: 'club-attendance', clubId: club.id, ...(repeated && { reason: 'REPEATED_ABSENCE' }),
        }, session.id)
      })(),
      publishGuardianNotice(scope.organizationId, absentUserIds, 'absence', session.id),
    ]).then((outcomes) => {
      for (const outcome of outcomes) if (outcome.status === 'rejected') {
        console.error('[attendance] notification failed', outcome.reason instanceof Error ? outcome.reason.name : 'unknown')
      }
    })

    return NextResponse.json({ session }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      const concurrentReplay = await findIdempotentResponse('attendance.create', scope.userId, idempotency.key).catch(() => null)
      if (concurrentReplay) return replayResponse(concurrentReplay)
      return NextResponse.json({ error: 'جلسه‌ای با همین عنوان و تاریخ برای این باشگاه ثبت شده است.' }, { status: 409 })
    }
    return governanceResponse(error) ?? NextResponse.json({ error: 'ثبت حضور و غیاب انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
