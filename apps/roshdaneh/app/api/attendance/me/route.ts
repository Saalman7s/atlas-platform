import { clubAccessWhere, getClubScope, personalAttendanceView } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

const headers = { 'Cache-Control': 'private, no-store' }

export async function GET() {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403, headers })

  const memberships = await db.growthClubMember.findMany({
    where: { userId: scope.userId, status: 'ACTIVE', club: clubAccessWhere(scope, personalAttendanceView) },
    select: { id: true, clubId: true, club: { select: { id: true, name: true } } },
  })
  const clubByMembership = new Map(memberships.map(({ id, clubId }) => [id, clubId]))
  const membershipIds = [...clubByMembership.keys()]
  if (membershipIds.length === 0) return NextResponse.json({ memberships: [], sessions: [] }, { headers })

  const sessions = await db.growthClubAttendanceSession.findMany({
    where: {
      organizationId: scope.organizationId, archivedAt: null,
      OR: memberships.map(({ id, clubId }) => ({ clubId, records: { some: { membershipId: id } } })),
    },
    orderBy: [{ sessionDate: 'desc' }],
    take: 200,
    select: {
      id: true, title: true, sessionDate: true,
      club: { select: { id: true, name: true } },
      records: {
        where: { membershipId: { in: membershipIds } },
        select: { membershipId: true, status: true, lateMinutes: true, note: true },
      },
    },
  })

  const ownSessions = sessions.flatMap((session) => {
    const records = session.records.filter(({ membershipId }) => clubByMembership.get(membershipId) === session.club.id)
    return records.length ? [{ ...session, records }] : []
  })
  return NextResponse.json({ memberships, sessions: ownSessions }, { headers })
}
