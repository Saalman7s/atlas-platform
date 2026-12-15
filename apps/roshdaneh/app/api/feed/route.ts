import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = Number(searchParams.get('page') ?? 1)
  const limit = Math.min(50, Number(searchParams.get('limit') ?? 20))
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || (page - 1) * limit > 2_147_483_647) {
    return NextResponse.json({ error: 'صفحه یا تعداد نامعتبر است.' }, { status: 400 })
  }

  const posts = await db.post.findMany({
    where: { user: { isActive: true, accountStatus: 'active' } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * limit,
    take: limit,
    include: {
      user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      book: { select: { id: true, title: true, author: true, coverUrl: true } },
      _count: { select: { likes: true, comments: true } },
    },
  })

  // check if current user liked/saved each post
  const postIds = posts.map((p) => p.id)
  const [likes, saves] = await Promise.all([
    db.like.findMany({ where: { userId: session.user.id, postId: { in: postIds } }, select: { postId: true } }),
    db.save.findMany({ where: { userId: session.user.id, postId: { in: postIds } }, select: { postId: true } }),
  ])
  const likedSet = new Set(likes.map((l) => l.postId))
  const savedSet = new Set(saves.map((s) => s.postId))

  const enriched = posts.map((p) => ({
    ...p,
    liked: likedSet.has(p.id),
    saved: savedSet.has(p.id),
  }))

  return NextResponse.json({ posts: enriched, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { type, bookId, body: postBody, rating, pagesRead } = body

  if (!type || !bookId) {
    return NextResponse.json({ error: 'type and bookId are required' }, { status: 400 })
  }

  const post = await db.post.create({
    data: {
      userId: session.user.id,
      type,
      bookId,
      body: postBody ?? '',
      rating: rating ? Number(rating) : null,
      pagesRead: pagesRead ? Number(pagesRead) : null,
    },
    include: {
      user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      book: { select: { id: true, title: true, author: true, coverUrl: true } },
    },
  })

  return NextResponse.json({ post }, { status: 201 })
}
