import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { isOrgAdmin } from '@/bonyad/lib/permissions'

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const clubId = searchParams.get('clubId') ?? undefined
  const weeks = Math.min(52, Math.max(1, Number(searchParams.get('weeks') ?? 8)))

  const since = new Date()
  since.setDate(since.getDate() - weeks * 7)

  const clubs = await db.growthClub.findMany({
    where: {
      organizationId: scope.organizationId,
      ...(isOrgAdmin(scope.role) ? {} : {
        members: { some: { userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } } },
      }),
      ...(clubId ? { id: clubId } : {}),
    },
    select: { id: true, name: true },
  })
  const clubIds = clubs.map((c) => c.id)

  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { organizationId: scope.organizationId, clubId: { in: clubIds }, sessionDate: { gte: since }, archivedAt: null },
    select: { id: true, clubId: true, sessionDate: true, records: { select: { membershipId: true, status: true, membership: { select: { user: { select: { name: true } } } } } } },
  })

  const byClub = clubs.map((club) => {
    const cs = sessions.filter((s) => s.clubId === club.id)
    const totals = { present: 0, absent: 0, late: 0, excused: 0 }
    const memberAbsences = new Map<string, { name: string; count: number }>()
    for (const s of cs) {
      for (const r of s.records) {
        if (r.status === 'PRESENT') totals.present++
        else if (r.status === 'ABSENT') { totals.absent++; const e = memberAbsences.get(r.membershipId) ?? { name: r.membership.user.name, count: 0 }; e.count++; memberAbsences.set(r.membershipId, e) }
        else if (r.status === 'LATE') totals.late++
        else if (r.status === 'EXCUSED') totals.excused++
      }
    }
    const total = totals.present + totals.absent + totals.late + totals.excused
    const rate = total ? Math.round((totals.present / total) * 100) : 0
    const atRisk = [...memberAbsences.entries()].filter(([, v]) => v.count >= 3).map(([id, v]) => ({ id, name: v.name, absences: v.count })).sort((a, b) => b.absences - a.absences)
    return { clubId: club.id, clubName: club.name, sessions: cs.length, totals, rate, atRisk }
  })

  return NextResponse.json({ weeks, clubs: byClub })
}
