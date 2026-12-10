import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope || (scope.role !== 'ADMIN' && scope.role !== 'SUPER_ADMIN')) {
    return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 })
  }
  const url = new URL(request.url)
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') || '50')))
  const clubId = url.searchParams.get('clubId') || undefined

  const [logs, clubs] = await Promise.all([
    db.attendanceAuditLog.findMany({
      where: { organizationId: scope.organizationId, ...(clubId ? { clubId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: limit,
    }),
    db.growthClub.findMany({
      where: { organizationId: scope.organizationId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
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
    logs: logs.map((log) => ({
      ...log,
      actorName: actorNames.get(log.actorId) ?? null,
      clubName: log.clubId ? clubNames.get(log.clubId) ?? null : null,
    })),
  })
}
