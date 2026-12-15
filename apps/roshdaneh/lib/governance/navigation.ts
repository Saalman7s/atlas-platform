import { db } from '@/bonyad/lib/db'
import {
  attendanceView, canAccessOrganization, clubAccessWhere, clubCreate, guardianLinksManage,
  personalAttendanceView, registrationReviewView, type ClubScope,
} from '@/bonyad/lib/clubs/access'
import { listDirectory } from '@/lib/attendance-lists/management'
import { guardianAccess } from './guardian'
import { canManageScopedRoles } from './scoped-role-management'

export async function governanceNavigation(userId: string, scope: ClubScope | null) {
  const identity = scope?.userId === userId ? scope : null
  const guardian = guardianAccess({ guardianIds: [userId] })
  const canManageRoles = Boolean(identity && canManageScopedRoles(identity))
  const [linked, attendance, personalAttendance, lists, assignments] = await Promise.all([
    guardian,
    identity && (canAccessOrganization(identity, clubCreate)
      || db.growthClub.findFirst({ where: clubAccessWhere(identity, attendanceView), select: { id: true } })),
    identity && db.growthClub.findFirst({ where: clubAccessWhere(identity, personalAttendanceView), select: { id: true } }),
    identity ? listDirectory(identity) : null,
    identity && !canManageRoles ? db.governanceAssignment.findFirst({
      where: { organizationId: identity.organizationId, OR: [{ userId }, { assignedById: userId }] }, select: { id: true },
    }) : null,
  ])
  return {
    organizationManagement: Boolean(identity && ['ADMIN', 'SUPER_ADMIN'].includes(identity.role)),
    attendance: Boolean(attendance),
    personalAttendance: Boolean(personalAttendance),
    lists: Boolean(lists && (lists.canCreate || lists.lists.length)),
    guardian: linked.links.length > 0,
    guardianManagement: Boolean(identity && canAccessOrganization(identity, guardianLinksManage)),
    scopedRoles: canManageRoles || Boolean(assignments),
    registrationReview: Boolean(identity && canAccessOrganization(identity, registrationReviewView)),
  }
}

export type GovernanceNavigation = Awaited<ReturnType<typeof governanceNavigation>>
