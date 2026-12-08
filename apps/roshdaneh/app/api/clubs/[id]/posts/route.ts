import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const { body: postBody } = body

  if (!postBody?.trim()) {
    return NextResponse.json({ error: 'body is required' }, { status: 400 })
  }

  try {
    const post = await db.clubPost.create({
      data: { clubId: id, userId: session.user.id, body: postBody.trim() },
      include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    })
    return NextResponse.json({ post }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
