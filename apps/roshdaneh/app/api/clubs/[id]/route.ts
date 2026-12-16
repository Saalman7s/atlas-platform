import { NextRequest, NextResponse } from 'next/server'
import { boundedJson, maxLogo } from '@/lib/storage/images'
import { fileError } from '@/lib/storage'
import { updateLogo } from '@/lib/storage/domain'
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
  const club = await db.club.findUnique({ where: { id }, select: { id: true, managerId: true, logoFileId: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })
  if (!canManageClub(viewer, club)) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })

  const body = await boundedJson(req, maxLogo).catch(fileError)
  if (body instanceof Response) return body
  const data: {
    name?: string
    about?: string | null
    city?: string | null
    managerId?: string | null
  } = {}

  if (typeof body.name === 'string') {
    const name = cleanText(body.name, 100)
    if (name.length < 2) return NextResponse.json({ error: 'نام باشگاه کوتاه است.' }, { status: 400 })
    data.name = name
  }
  if ('about' in body) data.about = cleanText(body.about, 1000) || null
  if ('city' in body) data.city = cleanText(body.city, 100) || null
  if ('managerId' in body) {
    return NextResponse.json({ error: 'برای انتقال مدیریت از فهرست اعضای باشگاه استفاده کنید.' }, { status: 422 })
  }

  const changeLogo = 'logoUrl' in body && body.logoUrl !== `/api/clubs/${id}/logo`
  if (changeLogo && body.logoUrl != null && typeof body.logoUrl !== 'string') return NextResponse.json({ error: 'لوگوی نامعتبر' }, { status: 422 })
  const updated = await (changeLogo
    ? updateLogo(club, body.logoUrl || null, data)
    : db.club.update({ where: { id, managerId: club.managerId }, data })).catch(fileError)
  if (updated instanceof Response) return updated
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
