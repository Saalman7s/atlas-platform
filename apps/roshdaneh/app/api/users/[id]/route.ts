import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await db.user.findUnique({
      where: { id: params.id },
      select: {
        id: true, username: true, displayName: true, bio: true, avatarUrl: true,
        bannerUrl: true, role: true, createdAt: true, libraryVisibility: true,
        _count: { select: { posts: true, followers: true, following: true } },
      },
    })
    if (!user) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 })

    const session = await getServerSession(authOptions)
    let isFollowing = false
    if (session?.user?.id && session.user.id !== params.id) {
      const f = await db.follow.findUnique({
        where: { followerId_followingId: { followerId: session.user.id, followingId: params.id } },
      }).catch(() => null)
      isFollowing = !!f
    }
    return NextResponse.json({ user, isFollowing, isSelf: session?.user?.id === params.id })
  } catch (e) {
    console.error('user GET error', e)
    return NextResponse.json({ error: 'خطا' }, { status: 500 })
  }
}

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.id === params.id) return NextResponse.json({ error: 'نمی‌توانید خودتان را دنبال کنید' }, { status: 400 })
  try {
    await db.follow.upsert({
      where: { followerId_followingId: { followerId: session.user.id, followingId: params.id } },
      create: { followerId: session.user.id, followingId: params.id },
      update: {},
    })
    return NextResponse.json({ ok: true, following: true })
  } catch (e) {
    console.error('follow error', e)
    return NextResponse.json({ error: 'خطا' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    await db.follow.deleteMany({ where: { followerId: session.user.id, followingId: params.id } })
    return NextResponse.json({ ok: true, following: false })
  } catch (e) {
    console.error('unfollow error', e)
    return NextResponse.json({ error: 'خطا' }, { status: 500 })
  }
}