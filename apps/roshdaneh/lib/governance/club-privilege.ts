import { type Prisma } from '@/bonyad/lib/db'
import { hasLevelTwo, levelTwoUserIds } from './level-two'
import { GovernanceError } from './errors'
import { verifyCurrentPassword } from './reauth'

export const isPrivilegedClubRole = (role: string) => role === 'MANAGER' || role === 'OWNER'

export async function confirmClubRoleChange(tx: Prisma.TransactionClient, actorId: string, targetId: string, password: unknown, grant: boolean) {
  if (grant && actorId === targetId) throw new GovernanceError('SELF_ACTION')
  if (grant && !await hasLevelTwo(targetId, tx)) throw new GovernanceError('TARGET_L2_REQUIRED')
  const proof = await verifyCurrentPassword(actorId, 'foundation', password)
  await proof.assertCurrent({ foundation: tx })
}

export async function requireAlternateClubOwner(tx: Prisma.TransactionClient, organizationId: string, clubId: string, excludedId: string) {
  const remaining = await tx.growthClubMember.findMany({
    where: { userId: { not: excludedId }, clubId, club: { organizationId }, status: 'ACTIVE', role: 'OWNER', user: {
      isActive: true, OR: [{ role: 'SUPER_ADMIN' }, { memberships: { some: { organizationId, active: true } } }],
    } },
    select: { userId: true },
  })
  if (!(await levelTwoUserIds(remaining.map(({ userId }) => userId), tx)).size) throw new GovernanceError('LAST_ELIGIBLE_ADMIN')
}
