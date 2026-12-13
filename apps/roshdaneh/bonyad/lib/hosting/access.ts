import { hasLevelTwo } from '@/lib/governance/level-two'
import { Role, db } from '@/bonyad/lib/db'
import { normalizeHostingRole } from '@atlas/hosting/core'
import type { TenantMembershipRole } from '@atlas/hosting/core'

export interface HostingSessionUser {
  id: string
  role: Role
  actualRole?: Role
  organizationId?: string
}

export async function isPlatformAdmin(user: HostingSessionUser): Promise<boolean> {
  const account = await db.user.findUnique({
    where: { id: user.id },
    select: { role: true, isActive: true },
  })
  if (!account?.isActive) throw new Error('حساب کاربری غیرفعال است')
  return account.role === Role.SUPER_ADMIN && await hasLevelTwo(user.id)
}

export async function listAccessibleOrganizations(user: HostingSessionUser) {
  if (await isPlatformAdmin(user)) {
    return db.organization.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
    })
  }

  const memberships = await db.organizationMembership.findMany({
    where: {
      userId: user.id,
      active: true,
      organization: { active: true },
    },
    include: { organization: true },
    orderBy: { organization: { name: 'asc' } },
  })

  return memberships.map(({ organization }) => organization)
}

export function toHostingRole(role: Role) {
  return normalizeHostingRole(role)
}

export function fromHostingRole(role: TenantMembershipRole): Role {
  switch (role) {
    case 'tenant-admin':
      return Role.ADMIN
    case 'operator':
      return Role.OPERATOR
    case 'personnel':
      return Role.PERSONNEL
  }
}

export async function canManageMemberships(user: HostingSessionUser, tenantId: string) {
  if (await isPlatformAdmin(user)) return true
  const membership = await db.organizationMembership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId: tenantId } },
    select: { role: true, active: true },
  })
  return membership?.active === true && (membership.role === Role.ADMIN || membership.role === Role.SUPER_ADMIN) && await hasLevelTwo(user.id)
}
