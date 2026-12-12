import bcrypt from 'bcryptjs'
import { db, Role } from '@/lib/mizban-db'
import type { CreateTenantValues } from '@/lib/validations/tenant'

export async function listTenants(params: { page: number; pageSize: number; search: string }) {
  const { page, pageSize, search } = params
  const where = search
    ? { name: { contains: search, mode: 'insensitive' as const } }
    : {}

  const [items, total] = await Promise.all([
    db.tenant.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        slug: true,
        venueType: true,
        city: true,
        active: true,
        createdAt: true,
        _count: { select: { users: true, events: true } },
      },
    }),
    db.tenant.count({ where }),
  ])

  return { items, total }
}

export async function findUserByUsername(username: string) {
  return db.user.findUnique({ where: { username } })
}

function slugify(name: string): string {
  // Persian/Arabic slugs 404 on the Next.js dynamic route matcher, so only
  // ASCII survives; a Persian-only name falls back to a random slug.
  const ascii = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return ascii || Math.random().toString(36).slice(2, 8)
}

async function generateUniqueSlug(tx: Parameters<Parameters<typeof db.$transaction>[0]>[0], name: string) {
  const base = slugify(name)
  let slug = base
  let i = 1
  while (await tx.tenant.findUnique({ where: { slug } })) {
    slug = `${base}-${++i}`
  }
  return slug
}

export async function createTenant(data: CreateTenantValues) {
  const passwordHash = await bcrypt.hash(data.adminPassword, 10)

  return db.$transaction(async (tx) => {
    const slug = await generateUniqueSlug(tx, data.name)
    const tenant = await tx.tenant.create({
      data: {
        name: data.name,
        slug,
        venueType: data.venueType,
        city: data.city || null,
        settings: {
          create: {
            venueName: data.name,
          },
        },
      },
    })

    await tx.user.create({
      data: {
        tenantId: tenant.id,
        fullName: data.adminFullName,
        username: data.adminUsername,
        passwordHash,
        role: Role.ADMIN,
      },
    })

    return tenant
  })
}

export async function findTenantBySlug(slug: string) {
  return db.tenant.findUnique({ where: { slug } })
}

export async function getTenantOrThrow(id: string) {
  const tenant = await db.tenant.findUnique({ where: { id } })
  if (!tenant) throw new Error('NOT_FOUND: مستأجر یافت نشد')
  return tenant
}

export async function setTenantActive(id: string, active: boolean) {
  await getTenantOrThrow(id)
  return db.tenant.update({
    where: { id },
    data: { active },
    select: {
      id: true,
      name: true,
      venueType: true,
      city: true,
      active: true,
      createdAt: true,
      _count: { select: { users: true, events: true } },
    },
  })
}

export async function listTenantUsers(tenantId: string) {
  await getTenantOrThrow(tenantId)
  return db.user.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, fullName: true, username: true, role: true, active: true, createdAt: true },
  })
}
