import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getViewer } from '@/lib/club-access'

export async function GET() {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const [clubs, memberships] = await Promise.all([
      db.club.findMany({
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          name: true,
          about: true,
          city: true,
          logoUrl: true,
          logoMime: true,
          managerId: true,
          _count: { select: { posts: true, units: true, challenges: true } },
          memberships: { where: { status: 'approved' }, select: { userId: true } },
          manager: { select: { displayName: true, username: true } },
        },
      }),
      db.clubMembership.findMany({ where: { userId: viewer.id }, select: { clubId: true, status: true } }),
    ])

    const statusMap = new Map(memberships.map((m) => [m.clubId, m.status]))

    return NextResponse.json({
      clubs: clubs.map((c) => ({
        id: c.id,
        name: c.name,
        about: c.about,
        city: c.city,
        logoUrl: c.logoMime ? `/api/clubs/${c.id}/logo` : c.logoUrl,
        managerName: c.manager?.displayName ?? c.manager?.username ?? null,
        memberCount: c.memberships.length,
        postCount: c._count.posts,
        unitCount: c._count.units,
        challengeCount: c._count.challenges,
        membershipStatus: statusMap.get(c.id) ?? null,
        canManage: viewer.isSuperuser || c.managerId === viewer.id,
      })),
    })
  } catch {
    return NextResponse.json({ error: 'دریافت باشگاه‌ها انجام نشد.' }, { status: 500 })
  }
}
