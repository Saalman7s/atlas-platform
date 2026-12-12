import { getClubScope, hasApprovedOrganizationAccess } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

export async function accessiblePost(postId: string) {
  const scope = await getClubScope()
  if (!scope) return { error: 'عضویت فعال در مجموعهٔ جاری لازم است.' as const, status: 403 as const }
  const isOrgAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'
  if (!isOrgAdmin && !await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)) return { error: 'درخواست عضویت مجموعه باید تأیید شده باشد.' as const, status: 403 as const }
  const post = await db.growthPost.findFirst({ where: { id: postId, organizationId: scope.organizationId, status: 'PUBLISHED' }, select: { id: true, clubId: true, authorId: true } })
  if (!post) return { error: 'نوشته پیدا نشد.' as const, status: 404 as const }
  if (post.clubId && !isOrgAdmin) {
    const membership = await db.growthClubMember.findFirst({ where: { clubId: post.clubId, userId: scope.userId, status: 'ACTIVE' }, select: { id: true } })
    if (!membership) return { error: 'دسترسی به نوشته‌های این باشگاه مجاز نیست.' as const, status: 403 as const }
  }
  return { scope, post, isOrgAdmin }
}
