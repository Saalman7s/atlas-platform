import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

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

  const where = {
    organizationId: scope.organizationId,
    clubId: { in: clubScope },
    ...(createdAt.gte || createdAt.lte ? { createdAt } : {}),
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

  return NextResponse.json({
    clubs,
    total,
    page,
    pageSize,
    logs: logs.map((log) => ({
      ...log,
      actorName: actorNames.get(log.actorId) ?? null,
      clubName: log.clubId ? clubNames.get(log.clubId) ?? null : null,
    })),
  })
}
