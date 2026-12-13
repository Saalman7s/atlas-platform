import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db, Role } from '@/bonyad/lib/db'
import { hasLevelTwo } from '@/lib/governance/level-two'
import { toHostingRole } from '@/bonyad/lib/hosting/access'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })

  const account = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      role: true,
      isActive: true,
      memberships: {
        where: { active: true, organization: { active: true } },
        select: {
          id: true,
          organizationId: true,
          userId: true,
          createdAt: true,
          role: true,
          active: true,
          hostingModules: true,
          user: { select: { name: true, email: true, phone: true } },
          organization: { select: { id: true, name: true, slug: true, active: true } },
        },
      },
    },
  })
  if (!account?.isActive) return NextResponse.json({ error: 'ACCOUNT_INACTIVE' }, { status: 401 })

  const hasPlatformRole = account.role === Role.SUPER_ADMIN
  const privileged = hasPlatformRole || account.memberships.some(({ role }) => role === Role.ADMIN || role === Role.SUPER_ADMIN)
  const verified = privileged && await hasLevelTwo(session.user.id)
  const platformAdministrator = hasPlatformRole && verified
  const organizations = platformAdministrator
    ? await db.organization.findMany({ where: { active: true }, select: { id: true, name: true, slug: true, active: true }, orderBy: { name: 'asc' } })
    : account.memberships.map(({ organization }) => organization).sort((a, b) => a.name.localeCompare(b.name, 'fa'))
  const sessionTenantId = organizations.some((item) => item.id === session.user.organizationId) ? session.user.organizationId : null
  const defaultTenantId = platformAdministrator
    ? organizations[0]?.id
    : account.memberships[0]?.organizationId
  const currentTenantId = sessionTenantId ?? defaultTenantId ?? null

  const ownMembership = account.memberships.find((membership) => membership.organizationId === currentTenantId)
  const canManage = Boolean(verified && (platformAdministrator || ownMembership?.role === Role.ADMIN || ownMembership?.role === Role.SUPER_ADMIN))
  const tenantMemberships = !currentTenantId ? [] : canManage
    ? await db.organizationMembership.findMany({
        where: { organizationId: currentTenantId },
        select: { id: true, organizationId: true, userId: true, role: true, active: true, hostingModules: true, user: { select: { name: true, email: true, phone: true } } },
        orderBy: { createdAt: 'asc' },
      })
    : ownMembership ? [ownMembership] : []

  return NextResponse.json({
    tenants: organizations.map((organization) => ({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      active: organization.active,
    })),
    currentTenantId,
    canManage,
    memberships: tenantMemberships.map((membership) => ({
      id: membership.id,
      tenantId: membership.organizationId,
      userId: membership.userId,
      role: toHostingRole(membership.role),
      active: membership.active,
      displayName: membership.user.name,
      email: membership.user.email,
      phone: membership.user.phone,
      modules: membership.hostingModules,
    })),
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}
