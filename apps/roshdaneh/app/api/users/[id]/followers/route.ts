import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const rows = await db.follow.findMany({
      where: { followingId: params.id },
      include: { follower: { select: { id: true, username: true, displayName: true, avatarUrl: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return NextResponse.json({ users: rows.map((r) => r.follower) })
  } catch (e) {
    console.error('followers error', e)
    return NextResponse.json({ users: [] })
  }
}