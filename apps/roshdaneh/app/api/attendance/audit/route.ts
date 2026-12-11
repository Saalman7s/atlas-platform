import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db, Prisma } from '@/bonyad/lib/db'
import { attendanceAuditActionLabels, describeAudit } from '@/lib/attendance-audit-format'
import { NextResponse } from 'next/server'

async function loadExcuseNames(logs: { action: string; details: unknown }[], organizationId: string) {
  const requestIds = [...new Set(logs.flatMap((log) => {
    if (log.action !== 'EXCUSE_APPROVE' && log.action !== 'EXCUSE_REJECT') return []
    const details = log.details as Record<string, unknown> | null
    return typeof details?.requestId === 'string' ? [details.requestId] : []
  }))]
  if (!requestIds.length) return new Map<string, string>()
  const rows = await db.attendanceExcuseRequest.findMany({
    where: { id: { in: requestIds }, organizationId },
    select: { id: true, membership: { select: { user: { select: { name: true } } } } },
  })
  return new Map(rows.map((row) => [row.id, row.membership.user.name]))
}

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 })

  const isAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'
  const clubs = await db.growthClub.findMany({
    where: isAdmin
      ? { organizationId: scope.organizationId }
      : {
          organizationId: scope.organizationId,
          members: { some: { userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } } },
        },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  })
  if (!isAdmin && clubs.length === 0) {
    return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 })
  }

  const url = new URL(request.url)
  const page = Math.max(1, Number(url.searchParams.get('page') || '1') || 1)
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') || '50') || 50))
  const requestedClubId = url.searchParams.get('clubId') || undefined
  const allowedClubIds = clubs.map((club) => club.id)
  const clubScope = isAdmin
    ? (requestedClubId ? [requestedClubId] : allowedClubIds)
    : (requestedClubId ? allowedClubIds.filter((id) => id === requestedClubId) : allowedClubIds)

  const fromParam = new Date(url.searchParams.get('from') || '')
  const toParam = new Date(url.searchParams.get('to') || '')
  const createdAt: { gte?: Date; lte?: Date } = {}
  if (!Number.isNaN(fromParam.getTime())) createdAt.gte = fromParam
  if (!Number.isNaN(toParam.getTime())) createdAt.lte = toParam

  const requestedAction = url.searchParams.get('action') || ''
  const action = requestedAction in attendanceAuditActionLabels ? requestedAction : ''

  const q = (url.searchParams.get('q') || '').trim().slice(0, 100)
  const searchOr: Prisma.AttendanceAuditLogWhereInput[] = []
  if (q) {
    const name = { contains: q, mode: 'insensitive' as const }
    const [users, excuses] = await Promise.all([
      db.user.findMany({
        where: { name, OR: [{ organizationId: scope.organizationId }, { organizationId: null }] },
        select: { id: true },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
      db.attendanceExcuseRequest.findMany({
        where: { organizationId: scope.organizationId, membership: { user: { name } } },
        select: { id: true },
        orderBy: { createdAt: 'desc' },
        take: 200,
      }),
    ])
    searchOr.push({ details: { path: ['userName'], string_contains: q } })
    if (users.length) searchOr.push({ actorId: { in: users.map((user) => user.id) } })
    for (const excuse of excuses) searchOr.push({ details: { path: ['requestId'], equals: excuse.id } })
  }

  const where = {
    organizationId: scope.organizationId,
    clubId: { in: clubScope },
    ...(action ? { action } : {}),
    ...(createdAt.gte || createdAt.lte ? { createdAt } : {}),
    ...(searchOr.length ? { OR: searchOr } : {}),
  }
  if (url.searchParams.get('format') === 'csv') {
    const logs = await db.attendanceAuditLog.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 10000,
    })
    const actorIds = [...new Set(logs.map((log) => log.actorId))]
    const actors = actorIds.length
      ? await db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } })
      : []
    const actorNames = new Map(actors.map((actor) => [actor.id, actor.name]))
    const clubNames = new Map(clubs.map((club) => [club.id, club.name]))
    const excuseNames = await loadExcuseNames(logs, scope.organizationId)
    const excuseName = (details: unknown) => {
      const requestId = (details as Record<string, unknown> | null)?.requestId
      return typeof requestId === 'string' ? excuseNames.get(requestId) ?? null : null
    }
    const cell = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const header = ['تاریخ', 'نوع تغییر', 'توضیح', 'جزئیات', 'باشگاه', 'انجام‌دهنده']
    const rows = logs.map((log) => [
      log.createdAt.toLocaleString('fa-IR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Tehran' }),
      attendanceAuditActionLabels[log.action] ?? log.action,
      describeAudit({ action: log.action, details: log.details as Record<string, unknown> | null, subjectName: excuseName(log.details) }),
      log.details ? JSON.stringify(log.details) : '',
      log.clubId ? clubNames.get(log.clubId) ?? '' : '',
      actorNames.get(log.actorId) ?? log.actorId,
    ])
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="roshdaneh-attendance-audit.csv"',
      },
    })
  }

  const [total, logs] = await Promise.all([
    db.attendanceAuditLog.count({ where }),
    db.attendanceAuditLog.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ])

  const actorIds = [...new Set(logs.map((log) => log.actorId))]
  const actors = actorIds.length
    ? await db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } })
    : []
  const actorNames = new Map(actors.map((actor) => [actor.id, actor.name]))
  const clubNames = new Map(clubs.map((club) => [club.id, club.name]))
  const excuseNames = await loadExcuseNames(logs, scope.organizationId)

  return NextResponse.json({
    clubs,
    total,
    page,
    pageSize,
    logs: logs.map((log) => {
      const requestId = (log.details as Record<string, unknown> | null)?.requestId
      return {
        ...log,
        actorName: actorNames.get(log.actorId) ?? null,
        clubName: log.clubId ? clubNames.get(log.clubId) ?? null : null,
        subjectName: typeof requestId === 'string' ? excuseNames.get(requestId) ?? null : null,
      }
    }),
  })
}
