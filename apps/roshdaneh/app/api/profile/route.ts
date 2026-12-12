import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { db as bonyadDb } from '@/bonyad/lib/db'
import { z } from 'zod'

const patchSchema = z.object({
  displayName: z.string().max(80).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
  bannerUrl: z.string().url().optional().or(z.literal('')),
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
        _count: { select: { posts: true, followers: true, following: true, comments: true } },
      },
    })
    if (!user) return NextResponse.json({ user: null }, { status: 404 })
    let organizationalProfile: { membershipKind: string | null; organizationName: string | null; organizationRole: string | null; registrationStatus: string | null; reviewNote: string | null } = { membershipKind: null, organizationName: null, organizationRole: null, registrationStatus: null, reviewNote: null }
    try {
      const bonyadUser = await bonyadDb.user.findFirst({
        where: { id: user.id },
        select: { registrationApplication: { select: { membershipKind: true, status: true, reviewNote: true, organization: { select: { name: true } } } }, memberships: { where: { active: true }, orderBy: { createdAt: 'asc' }, take: 1, select: { role: true, organization: { select: { name: true } } } } },
      })
      const application = bonyadUser?.registrationApplication
      const membership = bonyadUser?.memberships[0]
      organizationalProfile = { membershipKind: application?.membershipKind || null, organizationName: membership?.organization.name || application?.organization.name || null, organizationRole: membership?.role || null, registrationStatus: application?.status || null, reviewNote: application?.reviewNote || null }
    } catch (bridgeError) { console.warn('Bonyad profile details unavailable', bridgeError) }
    return NextResponse.json({ user: { ...user, ...organizationalProfile } })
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
        avatarUrl: data.avatarUrl === '' ? null : data.avatarUrl ?? undefined,
        bannerUrl: data.bannerUrl === '' ? null : data.bannerUrl ?? undefined,
        username: data.username ?? undefined,
        libraryVisibility: data.libraryVisibility ?? undefined,
      },
      select: { id: true, username: true, displayName: true, bio: true, avatarUrl: true, bannerUrl: true, libraryVisibility: true },
    })
    return NextResponse.json({ user })
  } catch (e) {
    console.error('profile PATCH error', e)
    return NextResponse.json({ error: 'خطا در ذخیره' }, { status: 500 })
  }
}
