import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const clubs = await db.club.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        _count: { select: { memberships: true, posts: true } },
        memberships: {
          where: { userId: session.user.id },
          select: { status: true },
        },
      },
    })

    const enriched = clubs.map((c) => ({
      id: c.id,
      name: c.name,
      sortOrder: c.sortOrder,
      memberCount: c._count.memberships,
      postCount: c._count.posts,
      membershipStatus: c.memberships[0]?.status ?? null,
    }))

    return NextResponse.json({ clubs: enriched })
  } catch {
    return NextResponse.json({ clubs: [] })
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { name } = body
  if (!name?.trim()) {
    return NextResponse.json({ error: 'name is required' }, { status: 400 })
  }

  try {
    const club = await db.club.create({
      data: { id: name.trim().toLowerCase().replace(/\s+/g, '-'), name: name.trim() },
    })
    return NextResponse.json({ club }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'failed to create club' }, { status: 500 })
  }
}
