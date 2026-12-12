import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { authOptions as bonyadAuthOptions } from '@/bonyad/lib/auth'
import { canManageClub, getClubScope } from '@/bonyad/lib/clubs/access'
import { db as bonyadDb } from '@/bonyad/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  try {
    const club = await db.club.findUnique({
      where: { id },
      include: {
        _count: { select: { memberships: true, posts: true } },
        memberships: {
          include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
          orderBy: { requestedAt: 'desc' },
        },
        posts: {
          include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
      },
    })

    if (!club) return NextResponse.json({ error: 'Club not found' }, { status: 404 })

    const myMembership = club.memberships.find((m) => m.userId === session.user.id)

    return NextResponse.json({
      club: {
        id: club.id,
        name: club.name,
        memberCount: club._count.memberships,
        postCount: club._count.posts,
        myStatus: myMembership?.status ?? null,
        members: club.memberships.map((m) => ({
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
      },
    })
  } catch {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 })
  }
}

const updateClubSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  summary: z.string().trim().min(10).max(300).optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  category: z.string().trim().min(2).max(50).optional(),
  meetingDay: z.string().trim().max(100).nullable().optional(),
  capacity: z.number().int().min(1).max(5000).nullable().optional(),
  status: z.enum(['OPEN', 'FULL', 'CLOSED']).optional(),
  icon: z.string().trim().max(500).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0)

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })

  const { id } = await params
  const parsed = updateClubSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'اطلاعات باشگاه معتبر نیست.' }, { status: 422 })

  const club = await bonyadDb.growthClub.findFirst({
    where: { id, organizationId: scope.organizationId },
    select: { id: true },
  })
  if (!club) return NextResponse.json({ error: 'باشگاه در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  if (!await canManageClub(scope.userId, scope.organizationId, club.id, scope.role)) {
    return NextResponse.json({ error: 'مدیر این باشگاه نیستید.' }, { status: 403 })
  }

  const { name, summary, description, category, meetingDay, capacity, status, icon } = parsed.data
  try {
    const updated = await bonyadDb.growthClub.update({
      where: { id: club.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(summary !== undefined ? { summary } : {}),
        ...(description !== undefined ? { description: description || null } : {}),
        ...(category !== undefined ? { category } : {}),
        ...(meetingDay !== undefined ? { meetingDay: meetingDay || null } : {}),
        ...(capacity !== undefined ? { capacity } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(icon !== undefined ? { icon: icon || null } : {}),
      },
      select: {
        id: true, slug: true, name: true, summary: true, description: true, category: true,
        capacity: true, meetingDay: true, status: true, icon: true,
      },
    })
    return NextResponse.json({ club: updated })
  } catch {
    return NextResponse.json({ error: 'به‌روزرسانی باشگاه انجام نشد.' }, { status: 500 })
  }
}
