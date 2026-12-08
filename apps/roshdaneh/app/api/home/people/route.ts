import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const users = await db.user.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })

    return NextResponse.json({
      people: users.map((u) => ({
        id: u.id,
        name: u.displayName ?? u.username,
        username: u.username,
        avatar: u.avatarUrl,
        bio: u.bio,
        isMe: u.id === session.user.id,
      })),
    })
  } catch (e) {
    console.error('Home people fetch error:', e)
    return NextResponse.json({ people: [], error: 'unavailable' }, { status: 503 })
  }
}
