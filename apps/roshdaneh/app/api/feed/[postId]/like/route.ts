import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(req: NextRequest, { params }: { params: Promise<{ postId: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { postId } = await params

  const existing = await db.like.findUnique({
    where: { userId_postId: { userId: session.user.id, postId } },
  })

  if (existing) {
    await db.like.delete({ where: { userId_postId: { userId: session.user.id, postId } } })
    return NextResponse.json({ liked: false })
  } else {
    await db.like.create({ data: { userId: session.user.id, postId } })
    return NextResponse.json({ liked: true })
  }
}
