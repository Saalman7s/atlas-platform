import { getServerSession } from 'next-auth'
import { authOptions } from '@/bonyad/lib/auth'
import { db, type Prisma } from '@/bonyad/lib/db'
import { resolveMobileIdentity } from '@/lib/mobile-auth'
import { loadScopedGrants } from '@/lib/governance/scoped-roles'
import { levelTwoUserIds } from '@/lib/governance/level-two'
import { allow, authorize, clubScope, organizationScope, platformScope, policyFor, type Actor, type Permission } from '@/lib/governance/policy'

export const clubView = { action: 'view', resource: 'club' } as const
export const directoryView = { action: 'view', resource: 'club-directory' } as const
export const attendanceReportView = { action: 'view', resource: 'report' } as const
export const personalAttendanceView = { action: 'view', resource: 'personal-attendance' } as const
export const attendanceView = { action: 'view', resource: 'attendance' } as const
export const attendanceExport = { action: 'export', resource: 'attendance' } as const
export const membershipManage = { action: 'manage', resource: 'club-membership' } as const
export const memberRoleAssign = { action: 'assign', resource: 'club-member-role' } as const
export const ownerRoleAssign = { action: 'assign', resource: 'club-owner-role' } as const
export const subdivisionView = { action: 'view', resource: 'subdivision' } as const
export const subdivisionRosterView = { action: 'view', resource: 'subdivision-roster' } as const
export const subdivisionManage = { action: 'manage', resource: 'subdivision' } as const
export const attendanceNotification = { action: 'view', resource: 'attendance-notification' } as const
export const attendanceAudit = { action: 'audit', resource: 'attendance-audit' } as const
export const attendanceAuditExport = { action: 'export', resource: 'attendance-audit' } as const
export const attendanceAuditDelete = { action: 'delete', resource: 'attendance-audit' } as const
export const attendanceJobManage = { action: 'manage', resource: 'attendance-job' } as const
export const backupExport = { action: 'export', resource: 'attendance-backup' } as const
export const backupRestore = { action: 'edit', resource: 'attendance-backup' } as const
export const organizationPrivilege = { action: 'manage', resource: 'organization-privilege' } as const
export const registrationReviewView = { action: 'view', resource: 'registration-review' } as const
export const registrationDocumentView = { action: 'view', resource: 'registration-document' } as const
export const paymentManage = { action: 'manage', resource: 'payment' } as const
export const paymentView = { action: 'view', resource: 'payment' } as const
export const paymentInspect = { action: 'inspect', resource: 'payment' } as const
export const paymentApprove = { action: 'approve', resource: 'payment' } as const
export const messagingView = { action: 'view', resource: 'messaging' } as const
export const messagingManage = { action: 'manage', resource: 'messaging' } as const
export const attendanceListCreate = { action: 'create', resource: 'attendance-list' } as const
export const attendanceListAssign = { action: 'assign', resource: 'attendance-list' } as const
export const guardianLinksManage = { action: 'manage', resource: 'guardian-links' } as const
export const guardianLinksApprove = { action: 'approve', resource: 'guardian-links' } as const
export const clubActivityModerate = { action: 'manage', resource: 'club-activity' } as const
export const clubCreate = { action: 'create', resource: 'club' } as const

const organizationMember = [directoryView, { action: 'view', resource: 'profile' }, messagingView] satisfies Permission[]
const clubMember = [clubView, personalAttendanceView, subdivisionView, messagingView] satisfies Permission[]
const clubManager = [...clubMember, attendanceView, attendanceExport, attendanceReportView, membershipManage, subdivisionManage, subdivisionRosterView, attendanceNotification, clubActivityModerate,
  messagingManage,
  attendanceAudit, attendanceAuditExport, { action: 'create', resource: 'attendance' }, { action: 'edit', resource: 'attendance' },
  { action: 'delete', resource: 'attendance' }, { action: 'view', resource: 'attendance-excuse' },
  { action: 'approve', resource: 'attendance-excuse' }, { action: 'reject', resource: 'attendance-excuse' }] satisfies Permission[]
const organizationAdmin = [...organizationMember, ...clubManager, memberRoleAssign, ownerRoleAssign,
  attendanceAuditDelete, attendanceJobManage, backupExport, backupRestore, registrationDocumentView, registrationReviewView,
  organizationPrivilege, paymentManage, paymentView, paymentInspect, paymentApprove, messagingManage, attendanceListCreate, attendanceListAssign, { action: 'approve', resource: 'registration-review' }, { action: 'reject', resource: 'registration-review' }, clubCreate, { action: 'create', resource: 'attendance-excuse' }] satisfies Permission[]
const platformAdmin = [attendanceJobManage, attendanceAuditDelete] satisfies Permission[]

export type ClubScope = { userId: string; organizationId: string; role: string; levelTwoVerified: boolean; actor: Actor }

export async function loadClubScopes(userIds: readonly string[], organizationId: string, client: Prisma.TransactionClient = db, clubId?: string): Promise<ClubScope[]> {
  if (!userIds.length) return []
  const [organization, users, scopedGrants] = await Promise.all([
    client.organization.findFirst({ where: { id: organizationId, active: true }, select: { id: true } }),
    client.user.findMany({
    where: { id: { in: [...userIds] }, isActive: true },
    select: {
      id: true, role: true,
      memberships: { where: { organizationId, active: true }, select: { role: true } },
      growthClubMemberships: {
        where: { status: 'ACTIVE', club: { organizationId }, ...(clubId ? { clubId } : {}) },
        select: { clubId: true, role: true },
      },
    },
    }),
    loadScopedGrants(organizationId, userIds, client),
  ])
  if (!organization) return []
  const privilegedIds = users.filter((user) => user.role === 'SUPER_ADMIN'
    || user.memberships.some(({ role }) => role === 'ADMIN' || role === 'SUPER_ADMIN')
    || user.growthClubMemberships.some(({ role }) => role === 'OWNER' || role === 'MANAGER')).map(({ id }) => id)
  const verified = await levelTwoUserIds(privilegedIds, client)
  return users.flatMap((user) => {
    const membershipRole = user.memberships[0]?.role
    const role = user.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : membershipRole === 'SUPER_ADMIN' ? 'ADMIN' : membershipRole
    if (!role) return []
    const levelTwoVerified = verified.has(user.id)
    const grants = allow(organizationScope(organizationId), levelTwoVerified && (role === 'ADMIN' || role === 'SUPER_ADMIN') ? organizationAdmin : organizationMember)
    if (levelTwoVerified && (membershipRole === 'ADMIN' || membershipRole === 'SUPER_ADMIN')) {
      grants.push(...allow(organizationScope(organizationId), [guardianLinksManage, guardianLinksApprove]))
    }
    if (levelTwoVerified && user.role === 'SUPER_ADMIN') grants.push(...allow(platformScope, platformAdmin))
    for (const membership of user.growthClubMemberships) {
      const permissions = !levelTwoVerified || membership.role === 'MEMBER' ? clubMember
        : membership.role === 'OWNER' ? [...clubManager, memberRoleAssign] : clubManager
      grants.push(...allow(clubScope(organizationId, membership.clubId), permissions))
    }
    grants.push(...(scopedGrants.get(user.id) ?? []))
    return [{ userId: user.id, organizationId, role, levelTwoVerified, actor: { id: user.id, grants } }]
  })
}

export async function loadClubScope(userId: string, organizationId: string, client: Prisma.TransactionClient = db, clubId?: string): Promise<ClubScope | null> {
  const [scope] = await loadClubScopes([userId], organizationId, client, clubId)
  return scope ?? null
}

export async function getClubScope(request?: Request) {
  if (request?.headers.get('authorization')?.startsWith('Bearer ')) {
    const identity = await resolveMobileIdentity(request)
    if (!identity) return null
    return loadClubScope(identity.userId, identity.organizationId)
  }
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !session.user.organizationId) return null
  return loadClubScope(session.user.id, session.user.organizationId)
}

export async function hasApprovedOrganizationAccess(userId: string, organizationId: string) {
  const application = await db.registrationApplication.findUnique({
    where: { userId }, select: { organizationId: true, status: true },
  })
  return application?.organizationId === organizationId && application.status === 'APPROVED'
}

export function canAccessOrganization(scope: ClubScope, permission: Permission) {
  return authorize(scope.actor, permission, organizationScope(scope.organizationId)).allowed
}

export function canAccessClub(scope: ClubScope, id: string, permission: Permission = clubView) {
  return authorize(scope.actor, permission, clubScope(scope.organizationId, id)).allowed
}

export function clubAccessWhere(scope: ClubScope, permission: Permission = clubView): Prisma.GrowthClubWhereInput {
  const policy = policyFor(scope.actor, permission)
  const organization = organizationScope(scope.organizationId)
  const candidates = [...new Set(policy.grants.flatMap(({ scope: path }) => (
    path.length === 2 && path[0].kind === 'organization' && path[0].id === scope.organizationId && path[1].kind === 'club' ? [path[1].id] : []
  )))]
  const tenant = { organizationId: scope.organizationId, organization: { active: true } }
  if (policy.decide(organization).allowed) {
    const excluded = candidates.filter((id) => !policy.decide(clubScope(scope.organizationId, id)).allowed)
    return { ...tenant, ...(excluded.length ? { AND: [{ id: { notIn: excluded } }] } : {}) }
  }
  const allowed = candidates.filter((id) => policy.decide(clubScope(scope.organizationId, id)).allowed)
  return { ...tenant, AND: [{ id: { in: allowed } }] }
}

export function canReviewAttendanceExcuse(scope: ClubScope, id: string, action: 'approve' | 'reject', subjectId: string) {
  return authorize(scope.actor, { action, resource: 'attendance-excuse' }, clubScope(scope.organizationId, id), { subjectId }).allowed
}
