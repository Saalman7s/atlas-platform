import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const session = await getServerSession(authOptions)
    const user = await db.user.findUnique({
      where: { id, isActive: true, accountStatus: 'active' },
      select: {
        id: true, username: true, displayName: true, bio: true, avatarUrl: true,
        bannerUrl: true, role: true, createdAt: true, libraryVisibility: true,
        posts: session?.user?.id ? { orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 10, select: { id: true, body: true, createdAt: true, book: { select: { title: true } } } } : false,
        _count: { select: {
          posts: true,
          followers: { where: { follower: { isActive: true, accountStatus: 'active' } } },
          following: { where: { following: { isActive: true, accountStatus: 'active' } } },
        } },
      },
    })
    if (!user) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 })

    let isFollowing = false
    if (session?.user?.id && session.user.id !== id) {
      const f = await db.follow.findUnique({
        where: { followerId_followingId: { followerId: session.user.id, followingId: id } },
      })
      isFollowing = !!f
    }
    return NextResponse.json({ user: { ...user, posts: user.posts ?? [] }, isFollowing, isSelf: session?.user?.id === id }, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (e) {
    console.error('user GET error', e)
    return NextResponse.json({ error: 'خطا' }, { status: 500 })
  }
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.id === id) return NextResponse.json({ error: 'نمی‌توانید خودتان را دنبال کنید' }, { status: 400 })
  try {
    const target = await db.user.findUnique({ where: { id, isActive: true, accountStatus: 'active' }, select: { id: true } })
    if (!target) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 })
    await db.follow.upsert({
      where: { followerId_followingId: { followerId: session.user.id, followingId: id } },
      create: { followerId: session.user.id, followingId: id },
      update: {},
    })
    return NextResponse.json({ ok: true, following: true })
  } catch (e) {
    console.error('follow error', e)
    return NextResponse.json({ error: 'خطا' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    await db.follow.deleteMany({ where: { followerId: session.user.id, followingId: id } })
    return NextResponse.json({ ok: true, following: false })
  } catch (e) {
    console.error('unfollow error', e)
    return NextResponse.json({ error: 'خطا' }, { status: 500 })
  }
}
