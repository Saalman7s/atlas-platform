import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const clubId = searchParams.get('clubId') || undefined
  const months = Math.min(12, Math.max(1, Number(searchParams.get('months') ?? 3)))
  const since = new Date()
  since.setMonth(since.getMonth() - months)

  const clubs = await db.growthClub.findMany({
    where: {
      organizationId: scope.organizationId,
      ...(scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN' ? {} : { members: { some: { userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } } } }),
      ...(clubId ? { id: clubId } : {}),
    },
    select: { id: true, name: true, members: { where: { status: 'ACTIVE' }, select: { id: true, user: { select: { id: true, name: true } } } } },
  })
  const clubIds = clubs.map((c) => c.id)

  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { organizationId: scope.organizationId, clubId: { in: clubIds }, sessionDate: { gte: since }, archivedAt: null },
    orderBy: { sessionDate: 'desc' },
    select: { clubId: true, sessionDate: true, records: { select: { membershipId: true, status: true } } },
  })

  const byMember = new Map<string, { name: string; clubName: string; total: number; present: number; absent: number; late: number; excused: number; streak: number; streakActive: boolean }>()
  for (const club of clubs) for (const m of club.members) byMember.set(m.id, { name: m.user.name, clubName: club.name, total: 0, present: 0, absent: 0, late: 0, excused: 0, streak: 0, streakActive: true })

  for (const s of sessions) {
    for (const r of s.records) {
      const agg = byMember.get(r.membershipId)
      if (!agg) continue
      agg.total += 1
      if (r.status === 'PRESENT') { agg.present += 1; if (agg.streakActive) agg.streakActive = false }
      else if (r.status === 'ABSENT') { agg.absent += 1; if (agg.streakActive) agg.streak += 1 }
      else if (r.status === 'LATE') { agg.late += 1; if (agg.streakActive) agg.streakActive = false }
      else if (r.status === 'EXCUSED') { agg.excused += 1; if (agg.streakActive) agg.streakActive = false }
    }
  }

  const rows = [...byMember.entries()].map(([membershipId, v]) => {
    const rate = v.total ? Math.round((v.present + v.late + v.excused) / v.total * 100) : 0
    const risk = v.total === 0 ? 'low' : v.streak >= 3 ? 'high' : rate < 60 ? 'high' : rate < 80 ? 'medium' : 'low'
    const { streakActive, ...rest } = v
    return { membershipId, ...rest, rate, risk }
  }).sort((a, b) => a.clubName.localeCompare(b.clubName) || a.name.localeCompare(b.name))

  return NextResponse.json({ months, rows })
}
