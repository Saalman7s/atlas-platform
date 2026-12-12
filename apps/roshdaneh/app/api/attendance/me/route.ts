import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const memberships = await db.growthClubMember.findMany({
    where: { userId: scope.userId, status: 'ACTIVE', club: { organizationId: scope.organizationId } },
    select: { id: true, clubId: true, club: { select: { id: true, name: true } } },
  })
  const membershipIds = memberships.map((m) => m.id)
  if (membershipIds.length === 0) return NextResponse.json({ memberships: [], sessions: [] })

  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { organizationId: scope.organizationId, records: { some: { membershipId: { in: membershipIds } } } },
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

  return NextResponse.json({ memberships, sessions })
}
