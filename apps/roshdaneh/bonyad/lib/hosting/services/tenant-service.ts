import bcrypt from 'bcryptjs'
import { db } from '@/bonyad/lib/db'
import { Role as FoundationRole } from '@/bonyad/lib/db'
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

export async function findUserByUsername(username: string) {
  const phone = normalizeMobile(username)
  return db.user.findFirst({ where: phone ? { phone } : { email: username } })
}

function slugify(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || Math.random().toString(36).slice(2, 8)
}

export async function createTenant(data: CreateTenantValues) {
  const phone = normalizeMobile(data.adminUsername)
  const email = data.adminUsername.includes('@') ? data.adminUsername : null
  if (!phone && !email) throw new Error('شمارهٔ موبایل یا ایمیل معتبر مدیر لازم است')
  const password = await bcrypt.hash(data.adminPassword, 10)
  const base = slugify(data.name)
  return db.$transaction(async (tx) => {
    let slug = base
    let sequence = 1
    while (await tx.organization.findUnique({ where: { slug } })) slug = `${base}-${++sequence}`
    const organization = await tx.organization.create({ data: { name: data.name, slug } })
    const tenant = await tx.tenant.create({
      data: {
        id: organization.id,
        organizationId: organization.id,
        name: data.name,
        slug,
        venueType: data.venueType,
        city: data.city || null,
        settings: { create: { venueName: data.name } },
      },
    })
    const user = await tx.user.upsert({
      where: phone ? { phone } : { email: email! },
      update: {},
      create: { name: data.adminFullName, phone, email, password, role: FoundationRole.ADMIN, organizationId: organization.id },
      select: { id: true },
    })
    await tx.organizationMembership.upsert({
      where: { userId_organizationId: { userId: user.id, organizationId: organization.id } },
      update: { role: FoundationRole.ADMIN, active: true },
      create: { userId: user.id, organizationId: organization.id, role: FoundationRole.ADMIN, active: true },
    })
    return tenant
  })
}

export async function findTenantBySlug(slug: string) {
  return db.tenant.findFirst({ where: { slug, active: true, organization: { active: true } } })
}

export async function getTenantOrThrow(id: string) {
  const tenant = await db.tenant.findFirst({ where: { id }, include: { organization: true } })
  if (!tenant) throw new Error('NOT_FOUND: مستأجر یافت نشد')
  return tenant
}

export async function setTenantActive(id: string, active: boolean) {
  const tenant = await getTenantOrThrow(id)
  const [, updated] = await db.$transaction([
    db.organization.update({ where: { id: tenant.organizationId }, data: { active } }),
    db.tenant.update({ where: { id }, data: { active }, include: { _count: { select: { events: true } } } }),
  ])
  const members = await db.organizationMembership.count({ where: { organizationId: tenant.organizationId } })
  return { ...updated, _count: { users: members, events: updated._count.events } }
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
