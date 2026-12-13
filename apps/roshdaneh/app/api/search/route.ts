import { attendanceView, clubAccessWhere, directoryView, getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || '').trim().slice(0, 100)
  if (q.length < 2) return NextResponse.json({ members: [], clubs: [], sessions: [] })

  const [members, clubs, sessions] = await Promise.all([
    db.growthClubMember.findMany({
      where: { status: 'ACTIVE', club: clubAccessWhere(scope), user: { isActive: true, name: { contains: q, mode: 'insensitive' } } },
      take: 10,
      select: { id: true, role: true, user: { select: { name: true } }, club: { select: { id: true, name: true } } },
    }),
    db.growthClub.findMany({
      where: { ...clubAccessWhere(scope, directoryView), name: { contains: q, mode: 'insensitive' } },
      take: 10,
      select: { id: true, name: true, summary: true },
    }),
    db.growthClubAttendanceSession.findMany({
      where: { organizationId: scope.organizationId, club: clubAccessWhere(scope, attendanceView), archivedAt: null, title: { contains: q, mode: 'insensitive' } },
      take: 10,
      select: { id: true, title: true, sessionDate: true, club: { select: { id: true, name: true } } },
    }),
  ])

  return NextResponse.json({ members, clubs, sessions }, { headers: { 'Cache-Control': 'private, no-store' } })
}
