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
      select: { id: true, displayName: true, username: true },
    })
    const mappedIdentities = await roshdanehDb.userIdentityMap.findMany({
      where: { roshdanehUserId: { in: children.map(({ id }) => id) } },
      select: { roshdanehUserId: true, bonyadUserId: true },
    })

    const bonyadDb = (await import('@/bonyad/lib/db')).db
    const result: Array<{ child: { id: string; name: string }; sessions: any[] }> = []

    for (const child of children) {
      const bonyadIds = mappedIdentities.filter((item) => item.roshdanehUserId === child.id).map((item) => item.bonyadUserId)
      const memberships = await bonyadDb.growthClubMember.findMany({
        where: { userId: { in: bonyadIds }, user: { isActive: true }, status: 'ACTIVE', club: { organization: { active: true } } },
        select: { id: true, clubId: true, club: { select: { organizationId: true } } },
      })
      const records = await bonyadDb.growthClubAttendanceRecord.findMany({
        where: { OR: memberships.map(({ id, clubId, club }) => ({
          membershipId: id, session: { archivedAt: null, clubId, organizationId: club.organizationId },
        })) },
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

    return NextResponse.json({ children: result }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    console.error('[attendance] children fetch failed', error instanceof Error ? error.message : error)
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}
