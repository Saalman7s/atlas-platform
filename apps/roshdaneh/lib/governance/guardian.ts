import { db as foundation, type Prisma } from '@/bonyad/lib/db'
import { db as social } from '@/lib/db'
import { levelTwoUserIds } from './level-two'
import { allow, authorize, organizationMemberScope, type Permission, type Resource } from './policy'

export const guardianCapabilities = ['ATTENDANCE', 'SUMMARY', 'SCHEDULE', 'REPORTS', 'ANNOUNCEMENTS', 'NOTIFICATIONS'] as const
export type GuardianCapability = (typeof guardianCapabilities)[number]
export type GuardianAttendanceCapability = 'ATTENDANCE' | 'SUMMARY'

const resources: Record<GuardianCapability, Resource> = {
  ATTENDANCE: 'guardian-attendance', SUMMARY: 'guardian-summary', SCHEDULE: 'guardian-schedule',
  REPORTS: 'guardian-report', ANNOUNCEMENTS: 'guardian-announcement', NOTIFICATIONS: 'guardian-notification',
}

const linkSelect = {
  id: true, organizationId: true, guardianId: true, childId: true, permissions: true,
  approvedAt: true, expiresAt: true, revokedAt: true,
  child: { select: { name: true } }, organization: { select: { name: true } },
} satisfies Prisma.GuardianLinkSelect

export type GuardianAccess = Prisma.GuardianLinkGetPayload<{ select: typeof linkSelect }>
export const guardianMemberKey = (organizationId: string, childId: string) => JSON.stringify([organizationId, childId])

export function canReadAsGuardian(link: GuardianAccess, capability: GuardianCapability, now = new Date()) {
  const { approvedAt } = link
  if (!approvedAt) return false
  const scope = organizationMemberScope(link.organizationId, link.childId)
  const permission: Permission = { action: 'view', resource: resources[capability] }
  const grants = allow(scope, link.permissions.map((item) => ({ action: 'view', resource: resources[item] })))
    .map((grant) => ({ ...grant, startsAt: approvedAt, expiresAt: link.expiresAt, revokedAt: link.revokedAt }))
  return authorize({ id: link.guardianId, grants }, permission, scope, { now }).allowed
}

export function canNotifyGuardian(link: GuardianAccess, capability: GuardianAttendanceCapability) {
  return canReadAsGuardian(link, 'NOTIFICATIONS') && canReadAsGuardian(link, capability)
}

export async function activeGuardianAccounts(ids: string[]) {
  if (!ids.length) return new Set<string>()
  const accounts = await social.user.findMany({
    where: { id: { in: ids }, isActive: true, accountStatus: 'active' }, select: { id: true },
  })
  return new Set(accounts.map(({ id }) => id))
}

export type GuardianAccessFilter = {
  guardianIds?: readonly string[]
  linkIds?: readonly string[]
  childIds?: readonly string[]
  organizationId?: string
  notification?: GuardianAttendanceCapability
  after?: string
  take?: number
}

export async function guardianAccess(filter: GuardianAccessFilter, client: Prisma.TransactionClient = foundation) {
  // Organization and member IDs always come from a verified stored link.
  const now = new Date()
  const candidates = await client.guardianLink.findMany({
    where: {
      ...(filter.guardianIds && { guardianId: { in: [...filter.guardianIds] } }),
      ...(filter.linkIds && { id: { in: [...filter.linkIds] } }),
      ...(filter.childIds && { childId: { in: [...filter.childIds] } }),
      ...(filter.after && { id: { gt: filter.after } }),
      organizationId: filter.organizationId,
      ...(filter.notification && { permissions: { hasEvery: ['NOTIFICATIONS', filter.notification] } }),
      approvedAt: { lte: now }, revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      guardian: { isActive: true }, child: { isActive: true }, organization: { active: true },
    },
    select: linkSelect, orderBy: { id: 'asc' }, take: filter.take,
  })
  if (!candidates.length) return { links: [], lastId: undefined }
  const guardians = [...new Set(candidates.map(({ guardianId }) => guardianId))]
  const members = [...new Set([...guardians, ...candidates.map(({ childId }) => childId)])]
  const [accounts, verified, memberships] = await Promise.all([
    activeGuardianAccounts(guardians),
    levelTwoUserIds(guardians, client),
    client.organizationMembership.findMany({
      where: { active: true, organizationId: { in: [...new Set(candidates.map(({ organizationId }) => organizationId))] }, userId: { in: members } },
      select: { organizationId: true, userId: true },
    }),
  ])
  const active = new Set(memberships.map(({ organizationId, userId }) => guardianMemberKey(organizationId, userId)))
  const links = candidates.filter((link) => accounts.has(link.guardianId) && verified.has(link.guardianId)
    && active.has(guardianMemberKey(link.organizationId, link.guardianId))
    && active.has(guardianMemberKey(link.organizationId, link.childId))
    && (filter.notification ? canNotifyGuardian(link, filter.notification)
      : guardianCapabilities.some((capability) => capability !== 'NOTIFICATIONS' && canReadAsGuardian(link, capability))))
  return { links, lastId: candidates.at(-1)?.id }
}
