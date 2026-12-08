import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const rows = await db.follow.findMany({
      where: { followerId: params.id },
      include: { following: { select: { id: true, username: true, displayName: true, avatarUrl: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return NextResponse.json({ users: rows.map((r) => r.following) })
  } catch (e) {
    console.error('following error', e)
    return NextResponse.json({ users: [] })
  }
}