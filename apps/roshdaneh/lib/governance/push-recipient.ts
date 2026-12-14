import { z } from 'zod'
import { db as foundation } from '@/bonyad/lib/db'
import { attendanceJobManage, attendanceNotification, canAccessClub, canAccessOrganization, loadClubScopes } from '@/bonyad/lib/clubs/access'
import { db } from '@/lib/db'
import { canManageClub, type Viewer } from '@/lib/club-access'
import { allow, authorize, socialClubScope } from './policy'
import { levelTwoUserIds } from './level-two'
import { guardianAccess } from './guardian'

const id = z.string().min(1)
const pushAuthorization = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('club-attendance'), clubId: id }),
  z.strictObject({ kind: z.literal('organization-attendance'), organizationId: id }),
  z.strictObject({ kind: z.literal('guardian-attendance'), linkIds: z.array(id).nonempty(), capability: z.enum(['ATTENDANCE', 'SUMMARY']) }),
  z.strictObject({ kind: z.literal('social-membership-result'), clubId: id, status: z.enum(['approved', 'rejected']) }),
])
export type PushAuthorization = z.infer<typeof pushAuthorization>

export async function foundationAttendanceRecipients(userIds: readonly string[], authorization: Extract<PushAuthorization, { kind: 'club-attendance' | 'organization-attendance' }>) {
  if (!userIds.length) return []
  const organizationId = authorization.kind === 'organization-attendance' ? authorization.organizationId : (
    await foundation.growthClub.findUnique({ where: { id: authorization.clubId }, select: { organizationId: true } })
  )?.organizationId
  if (!organizationId) return []

  const [accounts, mappings] = await Promise.all([
    db.user.findMany({ where: { id: { in: [...userIds] }, isActive: true, accountStatus: 'active' }, select: { id: true } }),
    db.userIdentityMap.findMany({ where: { OR: [{ roshdanehUserId: { in: [...userIds] } }, { bonyadUserId: { in: [...userIds] } }] },
      select: { bonyadUserId: true, roshdanehUserId: true } }),
  ])
  const bySocial = new Map<string, string[]>()
  const linkedFoundation = new Set<string>()
  for (const { bonyadUserId, roshdanehUserId } of mappings) {
    const group = bySocial.get(roshdanehUserId)
    if (group) group.push(bonyadUserId)
    else bySocial.set(roshdanehUserId, [bonyadUserId])
    linkedFoundation.add(bonyadUserId)
  }
  const identities = accounts.flatMap((account) => {
    // Accounts mirrored by the authentication bridge share their immutable id.
    const matches = bySocial.get(account.id) ?? (linkedFoundation.has(account.id) ? [] : [account.id])
    return matches.length === 1 ? [{ socialId: account.id, foundationId: matches[0] }] : []
  })
  const clubId = authorization.kind === 'club-attendance' ? authorization.clubId : undefined
  const scopes = await loadClubScopes(identities.map(({ foundationId }) => foundationId), organizationId, foundation, clubId)
  const permitted = new Set(scopes.filter((scope) => (
    clubId ? canAccessClub(scope, clubId, attendanceNotification) : canAccessOrganization(scope, attendanceJobManage)
  )).map(({ userId }) => userId))
  return identities.filter(({ foundationId }) => permitted.has(foundationId)).map(({ socialId }) => socialId)
}

export async function eligiblePushRecipients(userIds: readonly string[], context: unknown, clubId?: string | null): Promise<string[]> {
  if (!userIds.length) return []
  if (context != null) {
    const parsed = pushAuthorization.safeParse(context)
    if (!parsed.success) return []
    const authorization = parsed.data
    if (authorization.kind === 'club-attendance' || authorization.kind === 'organization-attendance') {
      return foundationAttendanceRecipients(userIds, authorization)
    }
    if (authorization.kind === 'guardian-attendance') {
      const { links } = await guardianAccess({ guardianIds: userIds, linkIds: authorization.linkIds, notification: authorization.capability })
      return [...new Set(links.map(({ guardianId }) => guardianId))]
    }
    if (authorization.clubId !== clubId) return []
    return socialRecipients(userIds, authorization.clubId, authorization.status)
  }
  // Older attendance jobs have no proof of their scope. The legacy jobs that
  // carry a social club id can still be resolved against that club's live data.
  return clubId ? socialRecipients(userIds, clubId) : []
}

async function socialRecipients(userIds: readonly string[], clubId: string, membershipStatus: 'approved' | 'rejected' = 'approved') {
  const club = await db.club.findUnique({
    where: { id: clubId },
    select: {
      id: true, managerId: true,
      memberships: { where: { status: membershipStatus, userId: { in: [...userIds] } }, select: { userId: true } },
    },
  })
  if (!club) return []
  const accounts: Viewer[] = await db.user.findMany({
    where: { id: { in: [...userIds] }, isActive: true, accountStatus: 'active' }, select: { id: true, isSuperuser: true, role: true },
  })
  const verified = await levelTwoUserIds(accounts.filter((account) => account.isSuperuser || account.id === club.managerId).map(({ id }) => id))
  const members = new Set(club.memberships.map(({ userId }) => userId))
  const scope = socialClubScope(clubId)
  const permission = { action: 'view', resource: 'social-club' } as const
  return accounts.filter((account) => {
    const grants = members.has(account.id) || canManageClub({ ...account, levelTwoVerified: verified.has(account.id) }, club) ? allow(scope, [permission]) : []
    return authorize({ id: account.id, grants }, permission, scope).allowed
  }).map(({ id }) => id)
}
