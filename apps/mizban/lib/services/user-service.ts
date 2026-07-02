import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import type { CreateUserValues } from '@/lib/validations/user'

export async function listUsers(tenantId: string, params: { page: number; pageSize: number; search: string }) {
  const { page, pageSize, search } = params
  const where = {
    tenantId,
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' as const } },
            { username: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  }

  const [items, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: { id: true, fullName: true, username: true, role: true, active: true, createdAt: true },
    }),
    db.user.count({ where }),
  ])

  return { items, total }
}

export async function findUserByUsername(username: string) {
  return db.user.findUnique({ where: { username } })
}

export async function createUser(tenantId: string, data: CreateUserValues) {
  const passwordHash = await bcrypt.hash(data.password, 10)
  return db.user.create({
    data: {
      tenantId,
      fullName: data.fullName,
      username: data.username,
      passwordHash,
      role: data.role,
    },
    select: { id: true, fullName: true, username: true, role: true, active: true, createdAt: true },
  })
}

export async function getUserOrThrow(tenantId: string, id: string) {
  const user = await db.user.findFirst({ where: { id, tenantId } })
  if (!user) throw new Error('NOT_FOUND: کاربر یافت نشد')
  return user
}

export async function setUserActive(tenantId: string, id: string, active: boolean) {
  await getUserOrThrow(tenantId, id)
  return db.user.update({
    where: { id },
    data: { active },
    select: { id: true, fullName: true, username: true, role: true, active: true, createdAt: true },
  })
}
