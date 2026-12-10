import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as roshdanehDb } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const children = await roshdanehDb.user.findMany({
      where: { parentId: session.user.id },
      select: { id: true, displayName: true, username: true, email: true },
    })

    const bonyadDb = (await import('@/bonyad/lib/db')).db
    const result: Array<{ child: { id: string; name: string }; sessions: any[] }> = []

    for (const child of children) {
      if (!child.email) { result.push({ child: { id: child.id, name: child.displayName ?? child.username }, sessions: [] }); continue }
      const bonyadUser = await bonyadDb.user.findUnique({ where: { email: child.email }, select: { id: true } })
      if (!bonyadUser) { result.push({ child: { id: child.id, name: child.displayName ?? child.username }, sessions: [] }); continue }

      const memberships = await bonyadDb.growthClubMember.findMany({
        where: { userId: bonyadUser.id, status: 'ACTIVE' },
        select: { id: true, club: { select: { id: true, name: true } } },
      })
      const membershipIds = memberships.map((m) => m.id)
      const records = await bonyadDb.growthClubAttendanceRecord.findMany({
        where: { membershipId: { in: membershipIds } },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          status: true,
          lateMinutes: true,
          note: true,
          createdAt: true,
          session: { select: { id: true, title: true, sessionDate: true, club: { select: { name: true } } } },
        },
      })

      const sessions = records.map((r) => ({
        id: r.id,
        status: r.status,
        lateMinutes: r.lateMinutes,
        note: r.note,
        createdAt: r.createdAt,
        sessionTitle: r.session.title,
        sessionDate: r.session.sessionDate,
        clubName: r.session.club.name,
      }))

      result.push({ child: { id: child.id, name: child.displayName ?? child.username }, sessions })
    }

    return NextResponse.json({ children: result })
  } catch (error) {
    console.error('[attendance] children fetch failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}
