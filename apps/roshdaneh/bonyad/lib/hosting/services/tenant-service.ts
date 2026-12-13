import { db } from '@/bonyad/lib/db'
import { Role as FoundationRole } from '@/bonyad/lib/db'
import { assertVerifiedPlatformAdministrator, auditFoundation, requireVerifiedTarget } from '@/lib/governance/foundation-admin'
import { GovernanceError } from '@/lib/governance/errors'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { normalizeMobile } from '@/bonyad/lib/registration'
import type { CreateTenantValues } from '@/bonyad/lib/hosting/validations/tenant'

export async function listTenants(params: { page: number; pageSize: number; search: string }) {
  const { page, pageSize, search } = params
  const where = search ? { name: { contains: search, mode: 'insensitive' as const } } : {}
  const organizations = await db.organization.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: { hostingTenant: { include: { _count: { select: { events: true } } } }, _count: { select: { memberships: true } } },
  })
  const total = await db.organization.count({ where })
  const items = await Promise.all(organizations.map(async (organization) => {
    const tenant = organization.hostingTenant ?? await db.tenant.upsert({
      where: { organizationId: organization.id },
      update: {},
      create: { id: organization.id, organizationId: organization.id, name: organization.name, slug: organization.slug, active: organization.active },
      include: { _count: { select: { events: true } } },
    })
    return {
      id: tenant.id,
      name: organization.name,
      slug: organization.slug,
      venueType: tenant.venueType,
      city: tenant.city,
      active: organization.active && tenant.active,
      createdAt: organization.createdAt,
      _count: { users: organization._count.memberships, events: tenant._count.events },
    }
  }))
  return { items, total }
}

function slugify(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || Math.random().toString(36).slice(2, 8)
}

export async function createTenant(data: CreateTenantValues, actorId: string, password: unknown) {
  await assertVerifiedPlatformAdministrator(actorId)
  const proof = await verifyCurrentPassword(actorId, 'foundation', password)
  const phone = normalizeMobile(data.adminUsername)
  const base = slugify(data.name)
  return db.$transaction(async (tx) => {
    await assertVerifiedPlatformAdministrator(actorId, tx, proof)
    const user = await tx.user.findUnique({ where: phone ? { phone } : { email: data.adminUsername }, select: { id: true } })
    if (!user) throw new GovernanceError('TARGET_L2_REQUIRED')
    if (user.id === actorId) throw new GovernanceError('SELF_ACTION')
    await requireVerifiedTarget(tx, user.id)
    let slug = base
    let sequence = 1
    while (await tx.organization.findUnique({ where: { slug }, select: { id: true } })) slug = `${base}-${++sequence}`
    const organization = await tx.organization.create({ data: { name: data.name, slug } })
    const tenant = await tx.tenant.create({
      data: {
        id: organization.id, organizationId: organization.id, name: data.name, slug,
        venueType: data.venueType, city: data.city || null, settings: { create: { venueName: data.name } },
      },
    })
    await tx.organizationMembership.create({ data: { userId: user.id, organizationId: organization.id, role: FoundationRole.ADMIN, active: true } })
    await auditFoundation(tx, { userId: actorId, organizationId: organization.id }, user.id, 'ORGANIZATION_CREATE_AND_ASSIGN_ADMIN')
    return tenant
  }, { isolationLevel: 'Serializable' })
}

export async function findTenantBySlug(slug: string) {
  return db.tenant.findFirst({ where: { slug, active: true, organization: { active: true } } })
}

export async function getTenantOrThrow(id: string) {
  const tenant = await db.tenant.findFirst({ where: { id }, include: { organization: true } })
  if (!tenant) throw new Error('NOT_FOUND: مستأجر یافت نشد')
  return tenant
}

export async function setTenantActive(id: string, active: boolean, actorId: string, password: unknown) {
  await assertVerifiedPlatformAdministrator(actorId)
  const proof = await verifyCurrentPassword(actorId, 'foundation', password)
  return db.$transaction(async (tx) => {
    await assertVerifiedPlatformAdministrator(actorId, tx, proof)
    const tenant = await tx.tenant.findUnique({ where: { id }, select: { organizationId: true, active: true } })
    if (!tenant) throw new Error('NOT_FOUND')
    await tx.organization.update({ where: { id: tenant.organizationId }, data: { active } })
    const updated = await tx.tenant.update({ where: { id }, data: { active }, include: { _count: { select: { events: true } } } })
    const members = await tx.organizationMembership.count({ where: { organizationId: tenant.organizationId } })
    await auditFoundation(tx, { userId: actorId, organizationId: tenant.organizationId }, tenant.organizationId, 'ORGANIZATION_STATUS_CHANGE', { before: tenant.active, after: active })
    return { ...updated, _count: { users: members, events: updated._count.events } }
  }, { isolationLevel: 'Serializable' })
}

export async function listTenantUsers(tenantId: string) {
  const tenant = await getTenantOrThrow(tenantId)
  const memberships = await db.organizationMembership.findMany({
    where: { organizationId: tenant.organizationId },
    include: { user: { select: { id: true, name: true, phone: true, email: true, role: true, isActive: true, createdAt: true } } },
    orderBy: { createdAt: 'desc' },
  })
  return memberships.map(({ user, active }) => ({ id: user.id, fullName: user.name, username: user.phone ?? user.email ?? '', role: user.role, active: active && user.isActive, createdAt: user.createdAt }))
}
