import { pendingRecipients } from '@/lib/messaging/recipients'
import { z } from 'zod'
import { db as foundation } from '@/bonyad/lib/db'
import { attendanceJobManage, attendanceNotification, canAccessClub, canAccessOrganization, loadClubScopes } from '@/bonyad/lib/clubs/access'
import { db } from '@/lib/db'
import { canManageClub, type Viewer } from '@/lib/club-access'
import { allow, authorize, socialClubScope } from './policy'
import { levelTwoUserIds } from './level-two'
import { guardianAccess } from './guardian'
import { activeSocialAccountIds } from './social-accounts'

const id = z.string().min(1)
export const governanceNoticeAuthorization = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('club-attendance'), clubId: id, reason: z.enum(['REPEATED_ABSENCE', 'REMINDER']).optional() }),
  z.strictObject({ kind: z.literal('organization-attendance'), organizationId: id }),
  z.strictObject({ kind: z.literal('guardian-attendance'), linkIds: z.array(id).nonempty(), capability: z.enum(['ATTENDANCE', 'SUMMARY']) }),
  z.strictObject({ kind: z.literal('guardian-announcement'), linkIds: z.array(id).nonempty() }),
])
const pushAuthorization = z.union([
  governanceNoticeAuthorization,
  z.strictObject({ kind: z.literal('chat'), messageId: id }),
  z.strictObject({ kind: z.literal('social-membership-result'), clubId: id, status: z.enum(['approved', 'rejected']) }),
])
export type PushAuthorization = z.infer<typeof pushAuthorization>

export async function foundationAttendanceRecipients(userIds: readonly string[], authorization: Extract<PushAuthorization, { kind: 'club-attendance' | 'organization-attendance' }>) {
  if (!userIds.length) return []
  const organizationId = authorization.kind === 'organization-attendance' ? authorization.organizationId : (
    await foundation.growthClub.findUnique({ where: { id: authorization.clubId }, select: { organizationId: true } })
  )?.organizationId
  if (!organizationId) return []

  // The authentication bridge mirrors immutable IDs. Contact matches cannot
  // transfer foundation notification permissions to another social account.
  const accounts = await activeSocialAccountIds(userIds)
  const clubId = authorization.kind === 'club-attendance' ? authorization.clubId : undefined
  const scopes = await loadClubScopes([...accounts], organizationId, foundation, clubId)
  return scopes.filter((scope) => (
    clubId ? canAccessClub(scope, clubId, attendanceNotification) : canAccessOrganization(scope, attendanceJobManage)
  )).map(({ userId }) => userId)
}

export async function eligiblePushRecipients(userIds: readonly string[], context: unknown, clubId?: string | null): Promise<string[]> {
  if (!userIds.length) return []
  if (context != null) {
    const parsed = pushAuthorization.safeParse(context)
    if (!parsed.success) return []
    const authorization = parsed.data
    if (authorization.kind === 'chat') return pendingRecipients(userIds, authorization.messageId, true)
    if (authorization.kind === 'club-attendance' || authorization.kind === 'organization-attendance') {
      return foundationAttendanceRecipients(userIds, authorization)
    }
    if (authorization.kind === 'guardian-attendance' || authorization.kind === 'guardian-announcement') {
      const notification = authorization.kind === 'guardian-announcement' ? 'ANNOUNCEMENTS' : authorization.capability
      const { links } = await guardianAccess({ guardianIds: userIds, linkIds: authorization.linkIds, notification })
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
