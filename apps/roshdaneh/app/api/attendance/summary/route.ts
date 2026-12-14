import { NextResponse } from 'next/server'
import { attendanceView, canAccessClub, getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const clubId = searchParams.get('clubId')
  const weeks = Math.min(Math.max(Number(searchParams.get('weeks') ?? 4), 1), 12)

  if (!clubId) return NextResponse.json({ error: 'clubId لازم است.' }, { status: 422 })
  const ok = canAccessClub(scope, clubId, attendanceView)
  if (!ok) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  const since = new Date()
  since.setUTCDate(since.getUTCDate() - weeks * 7)
  since.setUTCHours(0, 0, 0, 0)

  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { archivedAt: null, clubId, organizationId: scope.organizationId, sessionDate: { gte: since } },
    orderBy: { sessionDate: 'asc' },
    select: { id: true, title: true, sessionDate: true, records: { select: { status: true } } },
  })

  // Group by ISO week
  const weeksMap = new Map<string, { sessions: number; present: number; absent: number; late: number; excused: number }>()
  for (const s of sessions) {
    const d = new Date(s.sessionDate)
    const weekStart = new Date(d)
    weekStart.setUTCDate(d.getUTCDate() - d.getUTCDay())
    weekStart.setUTCHours(0, 0, 0, 0)
    const key = weekStart.toISOString().slice(0, 10)
    if (!weeksMap.has(key)) weeksMap.set(key, { sessions: 0, present: 0, absent: 0, late: 0, excused: 0 })
    const w = weeksMap.get(key)!
    w.sessions += 1
    for (const r of s.records) {
      if (r.status === 'PRESENT') w.present++
      else if (r.status === 'ABSENT') w.absent++
      else if (r.status === 'LATE') w.late++
      else if (r.status === 'EXCUSED') w.excused++
    }
  }

  const summary = [...weeksMap.entries()].map(([weekStart, v]) => ({ weekStart, ...v }))
  return NextResponse.json({ weeks: summary, totalSessions: sessions.length })
}
