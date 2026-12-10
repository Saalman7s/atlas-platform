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
  const logs = await db.attendanceAuditLog.findMany({
    where: { organizationId: scope.organizationId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })
  const actorIds = [...new Set(logs.map((log) => log.actorId))]
  const actors = actorIds.length
    ? await db.user.findMany({ where: { id: { in: actorIds } }, select: { id: true, name: true } })
    : []
  const names = new Map(actors.map((actor) => [actor.id, actor.name]))
  return NextResponse.json({ logs: logs.map((log) => ({ ...log, actorName: names.get(log.actorId) ?? null })) })
}
