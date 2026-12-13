import { NextResponse } from 'next/server'
import { canAccessOrganization, clubAccessWhere, getClubScope } from '@/bonyad/lib/clubs/access'
import { db, type Prisma } from '@/bonyad/lib/db'

export async function GET(_request: Request, context: { params: Promise<{ userId: string }> }) {
  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, { action: 'view', resource: 'profile' })) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { userId } = await context.params
  const user = await db.user.findFirst({
    where: { id: userId, organizationId: scope.organizationId, isActive: true },
    select: { id: true, name: true, bio: true, location: true, website: true, avatarMimeType: true, createdAt: true },
  })
  if (!user) return NextResponse.json({ error: 'پروفایل در مجموعهٔ جاری پیدا نشد.' }, { status: 404 })
  const visibleClub = clubAccessWhere(scope)
  const postsByUser: Prisma.GrowthPostWhereInput = {
    authorId: user.id,
    organizationId: scope.organizationId,
    status: 'PUBLISHED',
    OR: [{ clubId: null }, { club: visibleClub }],
  }
  const [posts, clubs, likesReceived] = await Promise.all([
    db.growthPost.count({ where: postsByUser }),
    db.growthClubMember.count({ where: { userId: user.id, status: 'ACTIVE', club: visibleClub } }),
    db.growthPostReaction.count({ where: { post: postsByUser } }),
  ])
  return NextResponse.json({ profile: { ...user, hasAvatar: Boolean(user.avatarMimeType), stats: { posts, clubs, likesReceived } } }, {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
