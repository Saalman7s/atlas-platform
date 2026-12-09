import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db, Role } from '@/bonyad/lib/db'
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

  const organizations = account.role === Role.SUPER_ADMIN
    ? await db.organization.findMany({ where: { active: true }, select: { id: true, name: true, slug: true, active: true }, orderBy: { name: 'asc' } })
    : account.memberships.map(({ organization }) => organization).sort((a, b) => a.name.localeCompare(b.name, 'fa'))
  const sessionTenantId = organizations.some((item) => item.id === session.user.organizationId) ? session.user.organizationId : null
  const defaultTenantId = account.role === Role.SUPER_ADMIN
    ? organizations[0]?.id
    : account.memberships[0]?.organizationId
  const currentTenantId = sessionTenantId ?? defaultTenantId ?? null

  const ownMembership = account.memberships.find((membership) => membership.organizationId === currentTenantId)
  const canManage = account.role === Role.SUPER_ADMIN || ownMembership?.role === Role.ADMIN
  const tenantMemberships = !currentTenantId ? [] : account.role === Role.SUPER_ADMIN || ownMembership?.role === Role.ADMIN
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
  })
}
