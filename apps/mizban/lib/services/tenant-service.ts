import bcrypt from 'bcryptjs'
import { db, Role } from '@/lib/db'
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

export async function createTenant(data: CreateTenantValues) {
  const passwordHash = await bcrypt.hash(data.adminPassword, 10)

  return db.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: data.name,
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
