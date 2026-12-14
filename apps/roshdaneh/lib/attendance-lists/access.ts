import { attendanceListAssign, loadClubScope, type ClubScope } from '@/bonyad/lib/clubs/access'
import { type AttendanceListAccess, type Prisma } from '@/bonyad/lib/db'
import { GovernanceError } from '@/lib/governance/errors'
import { hasLevelTwo } from '@/lib/governance/level-two'
import { allow, attendanceListScope, authorize, type Action, type Permission } from '@/lib/governance/policy'

export const listRead = { action: 'view', resource: 'attendance-list' } as const
export const listEdit = { action: 'edit', resource: 'attendance-list' } as const
export const listManage = { action: 'manage', resource: 'attendance-list' } as const
export const listExport = { action: 'export', resource: 'attendance-list' } as const
export const listAudit = { action: 'audit', resource: 'attendance-list' } as const

const permissions: Record<AttendanceListAccess, readonly Permission[]> = {
  VIEW: [listRead],
  EDIT: [listRead, listEdit],
  EXPORT: [listRead, listExport],
  MANAGE: [listRead, listEdit, listManage, listExport, listAudit],
}

export const listSelect = { id: true, organizationId: true, title: true, createdAt: true, createdById: true, archivedAt: true } as const
export type ListSummary = Prisma.AttendanceListGetPayload<{ select: typeof listSelect }>

export function activeSupervisor(userId: string, now: Date) {
  return { userId, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }
}

export function listActor(scope: ClubScope, list: ListSummary, supervisor?: { access: AttendanceListAccess; expiresAt: Date | null }) {
  const path = attendanceListScope(list.organizationId, list.id)
  const grants = supervisor ? allow(path, permissions[supervisor.access]).map((grant) => ({ ...grant, expiresAt: supervisor.expiresAt })) : []
  if (supervisor?.access === 'MANAGE' && !supervisor.expiresAt) grants.push({ ...attendanceListAssign, scope: path, effect: 'allow', expiresAt: null })
  return { path, actor: { id: scope.userId, grants: [...scope.actor.grants, ...grants] } }
}

export async function listAccess(client: Prisma.TransactionClient, identity: Pick<ClubScope, 'userId' | 'organizationId'>, listId: string, action: Action) {
  const [scope, row, verified] = await Promise.all([
    loadClubScope(identity.userId, identity.organizationId, client),
    client.attendanceList.findFirst({
      where: { id: listId, organizationId: identity.organizationId, organization: { active: true } },
      select: { ...listSelect, supervisors: { where: activeSupervisor(identity.userId, new Date()), select: { access: true, expiresAt: true }, take: 1 } },
    }),
    hasLevelTwo(identity.userId, client),
  ])
  if (!scope || !row || !verified) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
  const { supervisors, ...list } = row
  const access = listActor(scope, list, supervisors[0])
  const permitted = authorize(access.actor, { action, resource: 'attendance-list' }, access.path).allowed
  if (!permitted) throw new GovernanceError('ATTENDANCE_LIST_NOT_FOUND')
  return { scope, list, ...access }
}
