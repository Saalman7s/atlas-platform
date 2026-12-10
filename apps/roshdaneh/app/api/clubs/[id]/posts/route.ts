import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { sendPushToUsers } from '@/lib/push'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const { body: postBody } = body

  if (!postBody?.trim()) {
    return NextResponse.json({ error: 'body is required' }, { status: 400 })
  }

  const club = await db.club.findUnique({ where: { id }, select: { name: true } })
  if (!club) return NextResponse.json({ error: 'باشگاه یافت نشد.' }, { status: 404 })

  try {
    const post = await db.clubPost.create({
      data: { clubId: id, userId: session.user.id, body: postBody.trim() },
      include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    })

    // Tell the other approved members about the new post.
    const members = await db.clubMembership.findMany({
      where: { clubId: id, status: 'approved', userId: { not: session.user.id } },
      select: { userId: true },
    })
    if (members.length > 0) {
      await db.notification
        .createMany({
          data: members.map((m) => ({
            userId: m.userId,
            actorId: session.user.id,
            type: 'club_post',
            clubId: id,
            postId: post.id,
            snippet: `پست جدید در باشگاه «${club.name}»`,
          })),
        })
        .catch(() => {})
      await sendPushToUsers(
        members.map((m) => m.userId),
        {
          title: 'پست جدید باشگاه',
          body: `پست جدید در باشگاه «${club.name}»`,
          url: `/dashboard/roshdaneh/clubs/${id}?tab=posts`,
        },
      ).catch(() => {})
    }

    return NextResponse.json({ post }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
