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
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') || '50')))
  const requestedClubId = url.searchParams.get('clubId') || undefined
  const allowedClubIds = clubs.map((club) => club.id)
  const clubScope = isAdmin
    ? (requestedClubId ? [requestedClubId] : allowedClubIds)
    : (requestedClubId ? allowedClubIds.filter((id) => id === requestedClubId) : allowedClubIds)

  const logs = await db.attendanceAuditLog.findMany({
    where: { organizationId: scope.organizationId, clubId: { in: clubScope } },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })

  const actorIds = [...new Set(logs.map((log) => log.actorId))]
  const actors = actorIds.length
    ? await db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } })
    : []
  const actorNames = new Map(actors.map((actor) => [actor.id, actor.name]))
  const clubNames = new Map(clubs.map((club) => [club.id, club.name]))

  return NextResponse.json({
    clubs,
    logs: logs.map((log) => ({
      ...log,
      actorName: actorNames.get(log.actorId) ?? null,
      clubName: log.clubId ? clubNames.get(log.clubId) ?? null : null,
    })),
  })
}
