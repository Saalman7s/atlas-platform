import bcrypt from 'bcryptjs'
import { Role } from '@/lib/mizban-db'
import { db } from '@/lib/mizban-db'
import type { CreateUserValues, UpdateUserValues } from '@/lib/validations/user'

export class ManageUserForbiddenError extends Error {}

const userSelect = { id: true, fullName: true, username: true, role: true, modules: true, active: true, createdAt: true } as const

/** اولین مدیر مجموعه‌ی هر tenant (بر اساس تاریخ ایجاد) — مدیر اصلی و غیرقابل‌لمس */
export async function getPrimaryAdminId(tenantId: string): Promise<string | null> {
  const primary = await db.user.findFirst({
    where: { tenantId, role: Role.ADMIN },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true },
  })
  return primary?.id ?? null
}

/**
 * قوانین دست‌کاری کاربران توسط مدیر مجموعه:
 * - مدیر اصلی (اولین ADMIN تعریف‌شده) توسط هیچ‌کس (حتی خودش از این مسیر) قابل ویرایش/غیرفعال‌سازی/حذف نیست.
 * - سایر ADMINها فقط توسط مدیر اصلی قابل مدیریت‌اند؛ مدیرهای غیر اصلی نمی‌توانند مدیر دیگری را دست بزنند.
 * - OPERATORها توسط هر ADMIN قابل مدیریت‌اند.
 */
export async function assertCanManageUser(tenantId: string, actingUserId: string, targetId: string) {
  const primaryAdminId = await getPrimaryAdminId(tenantId)
  if (targetId === primaryAdminId) throw new ManageUserForbiddenError('مدیر اصلی مجموعه قابل ویرایش نیست')

  const target = await db.user.findFirst({ where: { id: targetId, tenantId }, select: { role: true } })
  if (!target) throw new Error('NOT_FOUND: کاربر یافت نشد')

  if (target.role === Role.ADMIN && actingUserId !== primaryAdminId) {
    throw new ManageUserForbiddenError('فقط مدیر اصلی مجموعه می‌تواند مدیران دیگر را ویرایش کند')
  }
}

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

  const [items, total, primaryAdminId] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: userSelect,
    }),
    db.user.count({ where }),
    getPrimaryAdminId(tenantId),
  ])

  return { items, total, primaryAdminId }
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
      modules: data.role === Role.OPERATOR ? data.modules : [],
    },
    select: userSelect,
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
    select: userSelect,
  })
}

export async function updateUserAccess(tenantId: string, id: string, data: UpdateUserValues) {
  await getUserOrThrow(tenantId, id)
  return db.user.update({
    where: { id },
    data: {
      role: data.role,
      modules: data.role === Role.OPERATOR ? data.modules : [],
    },
    select: userSelect,
  })
}

export async function updateUserName(tenantId: string, id: string, fullName: string) {
  await getUserOrThrow(tenantId, id)
  return db.user.update({ where: { id }, data: { fullName }, select: userSelect })
}

export async function updateUserPassword(tenantId: string, id: string, password: string) {
  await getUserOrThrow(tenantId, id)
  const passwordHash = await bcrypt.hash(password, 10)
  return db.user.update({ where: { id }, data: { passwordHash }, select: userSelect })
}

export async function deleteUser(tenantId: string, id: string) {
  await getUserOrThrow(tenantId, id)
  await db.user.delete({ where: { id } })
}
