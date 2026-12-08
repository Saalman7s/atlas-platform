import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true, username: true, displayName: true, bio: true, avatarUrl: true,
        createdAt: true,
        _count: { select: { posts: true, followers: true, following: true } },
      },
    })
    return NextResponse.json({ user })
  } catch {
    return NextResponse.json({ user: null }, { status: 200 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { displayName, bio, avatarUrl } = body

  const user = await db.user.update({
    where: { id: session.user.id },
    data: {
      displayName: displayName ?? undefined,
      bio: bio ?? undefined,
      avatarUrl: avatarUrl ?? undefined,
    },
    select: { id: true, username: true, displayName: true, bio: true, avatarUrl: true },
  })

  return NextResponse.json({ user })
}
