import { getClubScope, hasApprovedOrganizationAccess } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import ExploreFeed from '../../explore-feed'

export default async function CommunityPage() {
  const scope = await getClubScope()
  const admin = scope?.role === 'ADMIN' || scope?.role === 'SUPER_ADMIN'
  if (!scope || (!admin && !await hasApprovedOrganizationAccess(scope.userId, scope.organizationId))) {
    return <p className="p-6">برای دیدن نوشته‌ها، عضویت تأییدشده در مجموعه لازم است.</p>
  }
  const org = await db.organization.findUniqueOrThrow({ where: { id: scope.organizationId }, select: { name: true } })
  return <ExploreFeed viewerId={scope.userId} organizationName={org.name} isAdmin={admin} />
}
