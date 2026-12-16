import { growthSummary } from '@/lib/activities/summary'
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { db as bonyadDb } from '@/bonyad/lib/db'
import { z } from 'zod'

const patchSchema = z.object({
  displayName: z.string().max(80).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().or(z.literal('')).nullable().optional(),
  bannerUrl: z.string().url().or(z.literal('')).nullable().optional(),
  username: z.string().regex(/^[A-Za-z0-9_.]{3,32}$/).optional(),
  libraryVisibility: z.enum(['public', 'followers', 'private']).optional(),
})

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true, username: true, displayName: true, bio: true, avatarUrl: true,
        avatarKey: true, bannerUrl: true, role: true, requestedRole: true,
        approvalStatus: true, accountStatus: true, libraryVisibility: true,
        createdAt: true, updatedAt: true, lastLoginAt: true,
        isSuperuser: true,
        _count: { select: {
          posts: true, comments: true,
          followers: { where: { follower: { isActive: true, accountStatus: 'active' } } },
          following: { where: { following: { isActive: true, accountStatus: 'active' } } },
        } },
        posts: {
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 10,
          select: { id: true, createdAt: true, body: true, book: { select: { title: true } } },
        },
        comments: {
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 10,
          select: { id: true, createdAt: true, body: true, post: { select: { book: { select: { title: true } } } } },
        },
        likes: {
          where: { post: { user: { isActive: true, accountStatus: 'active' } } },
          orderBy: [{ createdAt: 'desc' }, { postId: 'desc' }], take: 10,
          select: { createdAt: true, post: { select: { id: true, body: true, book: { select: { title: true } } } } },
        },
      },
    })
    if (!user) return NextResponse.json({ user: null }, { status: 404 })
    let organizationalProfile: { membershipKind: string | null; organizationName: string | null; organizationRole: string | null; registrationStatus: string | null; reviewNote: string | null } = { membershipKind: null, organizationName: null, organizationRole: null, registrationStatus: null, reviewNote: null }
    let bonyadUser: any = null
    try {
      bonyadUser = await bonyadDb.user.findFirst({
        where: { id: user.id },
        select: {
          avatarMimeType: true,
          bannerMimeType: true,
          registrationApplication: { select: {
            organizationId: true, membershipKind: true, status: true, reviewNote: true,
            organization: { select: { name: true } },
          } },
          memberships: {
            where: { active: true, organizationId: session.user.organizationId ?? undefined, organization: { active: true } },
            orderBy: { createdAt: 'asc' }, take: 1,
            select: { role: true, organizationId: true, organization: { select: { name: true } } },
          },
        },
      })
      const membership = bonyadUser?.memberships[0]
      const registration = bonyadUser?.registrationApplication
      const application = membership && registration?.organizationId !== membership.organizationId ? null : registration
      organizationalProfile = { membershipKind: application?.membershipKind || null, organizationName: membership?.organization.name || application?.organization.name || null, organizationRole: membership?.role || null, registrationStatus: application?.status || null, reviewNote: application?.reviewNote || null }
    } catch (bridgeError) { console.warn('Bonyad profile details unavailable', bridgeError) }
    const { posts, comments, likes, ...profile } = user
    const activity = {
      posts: posts.map(({ id, createdAt, body, book }) => ({ id, createdAt, body, title: book.title })),
      replies: comments.map(({ id, createdAt, body, post }) => ({ id, createdAt, body, title: post.book.title })),
      likes: likes.map(({ createdAt, post }) => ({ id: post.id, createdAt, body: post.body, title: post.book.title })),
    }
    return NextResponse.json({ user: { ...profile, ...organizationalProfile, avatarMimeType: bonyadUser?.avatarMimeType || null, bannerMimeType: bonyadUser?.bannerMimeType || null, activity, summary: await growthSummary(user.id) } }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (e) {
    console.error('profile GET error', e)
    return NextResponse.json({ error: 'خطا در بارگذاری پروفایل' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: unknown
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }) }

  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'اطلاعات نامعتبر است', issues: parsed.error.flatten() }, { status: 422 })
  }
  const data = parsed.data

  // username uniqueness check
  if (data.username) {
    const existing = await db.user.findFirst({
      where: { username: data.username, NOT: { id: session.user.id } },
      select: { id: true },
    })
    if (existing) {
      return NextResponse.json({ error: 'این نام کاربری قبلاً گرفته شده است.' }, { status: 409 })
    }
  }

  try {
    const user = await db.user.update({
      where: { id: session.user.id },
      data: {
        displayName: data.displayName ?? undefined,
        bio: data.bio ?? undefined,
        avatarUrl: data.avatarUrl === '' ? null : data.avatarUrl,
        bannerUrl: data.bannerUrl === '' ? null : data.bannerUrl,
        username: data.username ?? undefined,
        libraryVisibility: data.libraryVisibility ?? undefined,
      },
      select: { id: true, username: true, displayName: true, bio: true, avatarUrl: true, bannerUrl: true, libraryVisibility: true },
    })
    return NextResponse.json({ user })
  } catch (e) {
    if (e && typeof e === 'object' && 'code' in e && e.code === 'P2002') {
      return NextResponse.json({ error: 'این نام کاربری قبلاً گرفته شده است.' }, { status: 409 })
    }
    console.error('profile PATCH error', e)
    return NextResponse.json({ error: 'خطا در ذخیره' }, { status: 500 })
  }
}
