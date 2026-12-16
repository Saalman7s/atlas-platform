import { NextRequest, NextResponse } from 'next/server'
import { resolveMobileIdentity } from '@/lib/mobile-auth'
import { db } from '@/lib/db'

const privateHeaders = { 'Cache-Control': 'private, no-store' }

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const identity = await resolveMobileIdentity(request)
  if (!identity) return NextResponse.json({ error: 'ورود لازم است.' }, { status: 401, headers: privateHeaders })

  const { id } = await params

  try {
    const club = await db.club.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        about: true,
        city: true,
        logoUrl: true,
        logoMime: true,
        managerId: true,
        manager: { select: { displayName: true, username: true } },
        memberships: {
          include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
          orderBy: { requestedAt: 'desc' },
        },
        units: { orderBy: { sortOrder: 'asc' }, select: { id: true, title: true, kind: true, about: true } },
        challenges: { orderBy: { sortOrder: 'asc' }, select: { id: true, title: true, description: true, points: true } },
      },
    })

    if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404, headers: privateHeaders })

    const viewer = await db.user.findUnique({
      where: { id: identity.userId },
      select: { isSuperuser: true },
    })
    const isManager = club.managerId === identity.userId || viewer?.isSuperuser === true
    const myMembership = club.memberships.find((m) => m.userId === identity.userId)
    const visibleMembers = isManager ? club.memberships : club.memberships.filter((m) => m.status === 'approved' || m.userId === identity.userId)

    return NextResponse.json(
      {
        club: {
          id: club.id,
          name: club.name,
          about: club.about,
          city: club.city,
          logoUrl: club.logoMime ? `/api/clubs/${club.id}/logo` : club.logoUrl,
          managerName: club.manager?.displayName ?? club.manager?.username ?? null,
          myStatus: myMembership?.status ?? null,
          isManager,
          memberCount: club.memberships.filter((m) => m.status === 'approved').length,
          members: visibleMembers.map((m) => ({
            userId: m.userId,
            username: m.user.username,
            displayName: m.user.displayName,
            avatarUrl: m.user.avatarUrl,
            status: m.status,
          })),
          units: club.units.map((u) => ({ id: u.id, title: u.title, kind: u.kind, about: u.about })),
          challenges: club.challenges.map((c) => ({ id: c.id, title: c.title, description: c.description, points: c.points })),
        },
      },
      { headers: privateHeaders },
    )
  } catch {
    return NextResponse.json({ error: 'باشگاه در دسترس نیست.' }, { status: 503, headers: privateHeaders })
  }
}
