import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  bio: z.string().trim().max(500).optional().default(''),
  location: z.string().trim().max(100).optional().default(''),
  website: z.string().trim().max(200).optional().default(''),
}).refine(({ website }) => {
  if (!website) return true
  try { return ['http:', 'https:'].includes(new URL(website).protocol) } catch { return false }
}, { path: ['website'], message: 'پیوند باید با http:// یا https:// آغاز شود.' })

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, phone: true, bio: true, location: true, website: true, avatarMimeType: true, organizationId: true },
  })
  if (!user) return NextResponse.json({ error: 'حساب پیدا نشد.' }, { status: 404 })
  const organization = user.organizationId ? await db.organization.findFirst({ where: { id: user.organizationId, active: true }, select: { id: true, name: true } }) : null
  const [posts, clubs, likesReceived, assessmentsReviewed] = organization ? await Promise.all([
    db.growthPost.count({ where: { authorId: user.id, organizationId: organization.id, status: 'PUBLISHED' } }),
    db.growthClubMember.count({ where: { userId: user.id, status: 'ACTIVE', club: { organizationId: organization.id } } }),
    db.growthPostReaction.count({ where: { post: { authorId: user.id, organizationId: organization.id, status: 'PUBLISHED' } } }),
    db.growthAssessmentSubmission.count({ where: { userId: user.id, organizationId: organization.id, status: 'REVIEWED' } }),
  ]) : [0, 0, 0, 0]
  return NextResponse.json({ profile: { ...user, organization, hasAvatar: Boolean(user.avatarMimeType), stats: { posts, clubs, likesReceived, assessmentsReviewed } } })
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات پروفایل معتبر نیست.' }, { status: 422 })
  const { name, bio, location, website } = parsed.data
  const profile = await db.user.update({
    where: { id: session.user.id },
    data: { name, bio: bio || null, location: location || null, website: website || null },
    select: { id: true, name: true, bio: true, location: true, website: true },
  })
  return NextResponse.json({ profile })
}
