import { NextRequest, NextResponse } from 'next/server'
import { resolveMobileIdentity } from '@/lib/mobile-auth'
import { db } from '@/lib/db'

const privateHeaders = { 'Cache-Control': 'private, no-store' }

export async function GET(request: NextRequest) {
  const identity = await resolveMobileIdentity(request)
  if (!identity) return NextResponse.json({ error: 'ورود لازم است.' }, { status: 401, headers: privateHeaders })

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
          manager: { select: { displayName: true, username: true } },
          _count: {
            select: {
              posts: true,
              units: true,
              challenges: true,
              memberships: { where: { status: 'approved' } },
            },
          },
        },
      }),
      db.clubMembership.findMany({ where: { userId: identity.userId }, select: { clubId: true, status: true } }),
    ])

    const statusMap = new Map(memberships.map((m) => [m.clubId, m.status]))

    return NextResponse.json(
      {
        clubs: clubs.map((c) => ({
          id: c.id,
          name: c.name,
          about: c.about,
          city: c.city,
          logoUrl: c.logoMime ? `/api/clubs/${c.id}/logo` : c.logoUrl,
          managerName: c.manager?.displayName ?? c.manager?.username ?? null,
          memberCount: c._count.memberships,
          postCount: c._count.posts,
          unitCount: c._count.units,
          challengeCount: c._count.challenges,
          membershipStatus: statusMap.get(c.id) ?? null,
        })),
      },
      { headers: privateHeaders },
    )
  } catch {
    return NextResponse.json({ error: 'دریافت باشگاه‌ها انجام نشد.' }, { status: 503, headers: privateHeaders })
  }
}
