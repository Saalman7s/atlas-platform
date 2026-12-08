import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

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
