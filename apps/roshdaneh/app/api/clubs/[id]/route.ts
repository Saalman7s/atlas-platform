import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { canManageClub, getViewer } from '@/lib/club-access'

type UnitTab = { id: string; title: string; body: string }

function cleanText(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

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
        manager: { select: { id: true, displayName: true, username: true } },
        memberships: {
          include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
          orderBy: { requestedAt: 'desc' },
        },
        posts: {
          include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
        units: { orderBy: { sortOrder: 'asc' } },
        challenges: { orderBy: { sortOrder: 'asc' } },
      },
    })

    if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })

    const canManage = canManageClub(viewer, club)
    const isManager = club.managerId === viewer.id
    const myMembership = club.memberships.find((m) => m.userId === viewer.id)
    const visibleMembers = isManager ? club.memberships : club.memberships.filter((m) => m.status === 'approved')

    return NextResponse.json({
      club: {
        id: club.id,
        name: club.name,
        about: club.about,
        city: club.city,
        logoUrl: club.logoMime ? `/api/clubs/${club.id}/logo` : club.logoUrl,
        managerId: club.managerId,
        managerName: club.manager?.displayName ?? club.manager?.username ?? null,
        myStatus: myMembership?.status ?? null,
        canManage,
        isManager,
        memberCount: club.memberships.filter((m) => m.status === 'approved').length,
        postCount: club.posts.length,
        members: visibleMembers.map((m) => ({
          userId: m.userId,
          username: m.user.username,
          displayName: m.user.displayName,
          avatarUrl: m.user.avatarUrl,
          status: m.status,
          requestedAt: m.requestedAt,
        })),
        posts: club.posts.map((p) => ({
          id: p.id,
          body: p.body,
          createdAt: p.createdAt,
          user: {
            id: p.user.id,
            username: p.user.username,
            displayName: p.user.displayName,
            avatarUrl: p.user.avatarUrl,
          },
        })),
        units: club.units.map((u) => ({
          id: u.id,
          title: u.title,
          kind: u.kind,
          about: u.about,
          members: (u.members as string[]) ?? [],
          tabs: (u.tabs as UnitTab[]) ?? [],
        })),
        challenges: club.challenges.map((c) => ({
          id: c.id,
          title: c.title,
          description: c.description,
          target: c.target,
          points: c.points,
        })),
      },
    })
  } catch {
    return NextResponse.json({ error: 'باشگاه در دسترس نیست.' }, { status: 503 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const club = await db.club.findUnique({ where: { id }, select: { id: true, managerId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  const body = await req.json().catch(() => ({}))
  const data: {
    name?: string
    about?: string | null
    city?: string | null
    logoUrl?: string | null
    logoData?: null
    logoMime?: null
    managerId?: string | null
  } = {}

  if (typeof body.name === 'string') {
    const name = cleanText(body.name, 100)
    if (name.length < 2) return NextResponse.json({ error: 'نام باشگاه کوتاه است.' }, { status: 400 })
    data.name = name
  }
  if ('about' in body) data.about = cleanText(body.about, 1000) || null
  if ('city' in body) data.city = cleanText(body.city, 100) || null
  if ('logoUrl' in body) {
    const logo = typeof body.logoUrl === 'string' ? body.logoUrl : ''
    data.logoUrl = logo ? logo.slice(0, 900_000) : null
    data.logoData = null
    data.logoMime = null
  }
  if ('managerId' in body) {
    if (!viewer.isSuperuser && club.managerId !== viewer.id) {
      return NextResponse.json({ error: 'فقط مدیر باشگاه می‌تواند مدیر را تغییر دهد.' }, { status: 403 })
    }
    data.managerId = typeof body.managerId === 'string' && body.managerId ? body.managerId : null
  }

  const updated = await db.club.update({ where: { id }, data })
  return NextResponse.json({
    club: {
      id: updated.id,
      name: updated.name,
      about: updated.about,
      city: updated.city,
      logoUrl: updated.logoMime ? `/api/clubs/${updated.id}/logo` : updated.logoUrl,
      managerId: updated.managerId,
    },
  })
}
