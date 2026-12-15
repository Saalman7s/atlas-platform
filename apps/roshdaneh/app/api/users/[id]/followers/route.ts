import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const rows = await db.follow.findMany({
      where: { followingId: id, follower: { isActive: true, accountStatus: 'active' } },
      include: { follower: { select: { id: true, username: true, displayName: true, avatarUrl: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return NextResponse.json({ users: rows.map((r) => r.follower) })
  } catch (e) {
    console.error('followers error', e)
    return NextResponse.json({ error: 'دریافت فهرست انجام نشد.' }, { status: 500 })
  }
}
