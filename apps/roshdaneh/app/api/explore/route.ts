import { feed, invalidate } from '@/lib/messaging/transport'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getClubScope, hasApprovedOrganizationAccess } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { decodeExploreCursor, encodeExploreCursor } from '@/bonyad/lib/explore/pagination'

const postSchema = z.object({ content: z.string().trim().min(1).max(2000), clubId: z.string().min(1).nullable().optional() })

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const isOrgAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'
  if (!isOrgAdmin && !await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)) return NextResponse.json({ error: 'درخواست عضویت مجموعه باید تأیید شده باشد.' }, { status: 403 })

  const url = new URL(request.url)
  const clubId = url.searchParams.get('club') || undefined
  const rawCursor = url.searchParams.get('cursor')
  const cursor = rawCursor ? decodeExploreCursor(rawCursor) : null
  if (rawCursor && !cursor) return NextResponse.json({ error: 'نشانگر صفحه‌بندی معتبر نیست؛ فید را تازه‌سازی کنید.' }, { status: 422 })
  const memberships = await db.growthClubMember.findMany({ where: { userId: scope.userId, status: 'ACTIVE', club: { organizationId: scope.organizationId } }, select: { clubId: true } })
  const clubIds = memberships.map((item) => item.clubId)
  if (clubId && !isOrgAdmin && !clubIds.includes(clubId)) return NextResponse.json({ error: 'عضویت فعال در این باشگاه لازم است.' }, { status: 403 })
  const where = {
    organizationId: scope.organizationId,
    status: 'PUBLISHED' as const,
    ...(clubId ? { clubId } : { OR: [{ clubId: null }, ...(clubIds.length ? [{ clubId: { in: clubIds } }] : [])] }),
    ...(cursor ? { AND: [{ OR: [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: cursor.id } }] }] } : {}),
  }
  const [rows, clubs] = await Promise.all([db.growthPost.findMany({
    where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 21,
    select: {
      id: true, content: true, createdAt: true, authorId: true,
      author: { select: { id: true, name: true } }, club: { select: { id: true, name: true } },
      comments: { take: 3, orderBy: { createdAt: 'desc' }, select: { id: true, content: true, createdAt: true, author: { select: { id: true, name: true } } } },
      _count: { select: { comments: true, reactions: true } },
      reactions: { where: { userId: scope.userId }, select: { id: true } },
    },
  }), db.growthClub.findMany({ where: isOrgAdmin ? { organizationId: scope.organizationId } : { id: { in: clubIds } }, select: { id: true, name: true }, orderBy: { name: 'asc' } })])
  const posts = rows.slice(0, 20)
  const lastPost = posts[posts.length - 1]
  return NextResponse.json({
    posts: posts.map(({ reactions, ...post }) => ({ ...post, comments: post.comments.reverse(), viewerLiked: reactions.length > 0 })),
    nextCursor: rows.length > 20 && lastPost ? encodeExploreCursor({ id: lastPost.id, createdAt: lastPost.createdAt }) : null,
    clubs,
  })
}

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const isOrgAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'
  if (!isOrgAdmin && !await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)) return NextResponse.json({ error: 'درخواست عضویت مجموعه باید تأیید شده باشد.' }, { status: 403 })
  const parsed = postSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'متن نوشته معتبر نیست.' }, { status: 422 })
  const recentPosts = await db.growthPost.count({ where: { authorId: scope.userId, createdAt: { gte: new Date(Date.now() - 60_000) } } })
  if (recentPosts >= 5) return NextResponse.json({ error: 'برای انتشار نوشته‌های بیشتر کمی صبر کنید.' }, { status: 429, headers: { 'Retry-After': '60' } })
  let clubId: string | null = null
  if (parsed.data.clubId) {
    const club = await db.growthClub.findFirst({ where: { id: parsed.data.clubId, organizationId: scope.organizationId, status: { not: 'CLOSED' } }, select: { id: true } })
    if (!club) return NextResponse.json({ error: 'باشگاه در دسترس نیست.' }, { status: 404 })
    const activeMember = isOrgAdmin || await db.growthClubMember.findFirst({ where: { clubId: club.id, userId: scope.userId, status: 'ACTIVE' }, select: { id: true } })
    if (!activeMember) return NextResponse.json({ error: 'برای انتشار در این باشگاه باید عضو فعال باشید.' }, { status: 403 })
    clubId = club.id
  }
  const post = await db.growthPost.create({ data: { organizationId: scope.organizationId, authorId: scope.userId, clubId, content: parsed.data.content }, select: { id: true } })
  await invalidate([feed(scope.organizationId, clubId)])
  return NextResponse.json({ post }, { status: 201 })
}
