import { getServerSession } from 'next-auth'
import { hasLevelTwo } from '@/lib/governance/level-two'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { allow, authorize, memberScope, platformScope, socialClubScope, type Permission } from '@/lib/governance/policy'

export type Viewer = { id: string; isSuperuser: boolean; role: string; levelTwoVerified?: boolean }

export async function getViewer(): Promise<Viewer | null> {
  const session = await getServerSession(authOptions)
  const id = session?.user?.id
  if (!id) return null
  const user = await db.user.findFirst({ where: { id, isActive: true, accountStatus: 'active' }, select: { isSuperuser: true, role: true, managedClubs: { take: 1, select: { id: true } } } })
  if (!user) return null
  return { id, isSuperuser: user.isSuperuser, role: user.role,
    levelTwoVerified: (user.isSuperuser || user.managedClubs.length > 0) && await hasLevelTwo(id) }
}

const manage = { action: 'manage', resource: 'social-club' } as const
const assign = { action: 'assign', resource: 'social-club' } as const
const view = { action: 'view', resource: 'social-club' } as const
const roster = { action: 'view', resource: 'social-club-roster' } as const
const approve = { action: 'approve', resource: 'social-club-roster' } as const
const reject = { action: 'reject', resource: 'social-club-roster' } as const

export function authorizeSocialClub(viewer: Viewer, club: { id: string; managerId?: string | null }, permission: Permission, subjectId?: string) {
  const scope = socialClubScope(club.id)
  const grants = allow(scope, [view])
  if (viewer.levelTwoVerified && viewer.isSuperuser) grants.push(...allow(platformScope, [manage, assign]))
  if (viewer.levelTwoVerified && club.managerId === viewer.id) grants.push(...allow(scope, [manage, assign, roster, approve, reject]))
  return authorize({ id: viewer.id, grants }, permission, scope, { subjectId }).allowed
}

export function canManageClub(viewer: Viewer, club: { id: string; managerId: string | null }) {
  return authorizeSocialClub(viewer, club, manage)
}

export function canViewOwnProfile(viewer: Viewer, userId: string) {
  const permission = { action: 'view', resource: 'profile' } as const
  return authorize({ id: viewer.id, grants: allow(memberScope(viewer.id), [permission]) }, permission, memberScope(userId)).allowed
}
