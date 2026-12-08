import bcrypt from 'bcryptjs'
import { db, Role, Module } from '@/bonyad/lib/hosting/db'
import { Role as FoundationRole } from '@/bonyad/lib/db'
import { normalizeMobile } from '@/bonyad/lib/registration'
import type { CreateUserValues, UpdateUserValues } from '@/bonyad/lib/hosting/validations/user'

export class ManageUserForbiddenError extends Error {}

const userSelect = { id: true, name: true, phone: true, email: true, isActive: true, createdAt: true } as const

export async function getPrimaryAdminId(tenantId: string): Promise<string | null> {
  const primary = await db.organizationMembership.findFirst({
    where: { organizationId: tenantId, role: FoundationRole.ADMIN },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { userId: true },
  })
  return primary?.userId ?? null
}

export async function assertCanManageUser(tenantId: string, actingUserId: string, targetId: string) {
  if (targetId === await getPrimaryAdminId(tenantId)) throw new ManageUserForbiddenError('مدیر اصلی مجموعه قابل ویرایش نیست')
  const target = await db.organizationMembership.findUnique({
    where: { userId_organizationId: { userId: targetId, organizationId: tenantId } },
    select: { role: true, active: true },
  })
  if (!target) throw new Error('NOT_FOUND: کاربر یافت نشد')
  if (target.role === FoundationRole.ADMIN && actingUserId !== await getPrimaryAdminId(tenantId)) {
    throw new ManageUserForbiddenError('فقط مدیر اصلی مجموعه می‌تواند مدیران دیگر را ویرایش کند')
  }
}

export async function listUsers(tenantId: string, params: { page: number; pageSize: number; search: string }) {
  const { page, pageSize, search } = params
  const where = {
    organizationId: tenantId,
    ...(search ? { user: { OR: [
      { name: { contains: search, mode: 'insensitive' as const } },
      { phone: { contains: search, mode: 'insensitive' as const } },
      { email: { contains: search, mode: 'insensitive' as const } },
    ] } } : {}),
  }
  const [memberships, total, primaryAdminId] = await Promise.all([
    db.organizationMembership.findMany({ where, include: { user: { select: userSelect } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    db.organizationMembership.count({ where }),
    getPrimaryAdminId(tenantId),
  ])
  const items = memberships.map((membership) => ({
    id: membership.userId,
    fullName: membership.user.name,
    username: membership.user.phone ?? membership.user.email ?? '',
    role: membership.role === FoundationRole.ADMIN ? Role.ADMIN : Role.OPERATOR,
    modules: membership.hostingModules,
    active: membership.active && membership.user.isActive,
    createdAt: membership.createdAt,
  }))
  return { items, total, primaryAdminId }
}

export async function findUserByUsername(username: string) {
  const normalizedPhone = normalizeMobile(username)
  return db.user.findFirst({ where: normalizedPhone ? { phone: normalizedPhone } : { email: username }, select: { id: true } })
}

export async function createUser(tenantId: string, data: CreateUserValues) {
  const phone = normalizeMobile(data.username)
  const email = data.username.includes('@') ? data.username : null
  if (!phone && !email) throw new Error('برای حساب بنیاد شمارهٔ موبایل یا ایمیل معتبر لازم است')
  const role = data.role === Role.ADMIN ? FoundationRole.ADMIN : FoundationRole.OPERATOR
  return db.$transaction(async (tx) => {
    const existingUser = await tx.user.findUnique({ where: phone ? { phone } : { email: email! }, select: userSelect })
    if (existingUser && await tx.organizationMembership.findUnique({ where: { userId_organizationId: { userId: existingUser.id, organizationId: tenantId } }, select: { id: true } })) {
      throw new Error('USER_ALREADY_IN_ORGANIZATION')
    }
    if (!existingUser && !data.password) throw new Error('PASSWORD_REQUIRED')
    const password = data.password ? await bcrypt.hash(data.password, 10) : undefined
    const user = existingUser ?? await tx.user.create({ data: { name: data.fullName, phone, email, password: password!, role: FoundationRole.OPERATOR, organizationId: tenantId }, select: userSelect })
    const membership = await tx.organizationMembership.create({
      data: { userId: user.id, organizationId: tenantId, role, active: true, hostingModules: data.role === Role.OPERATOR ? data.modules : [] },
    })
    return { id: user.id, fullName: user.name, username: user.phone ?? user.email ?? '', role: data.role, modules: membership.hostingModules, active: membership.active, createdAt: membership.createdAt }
  })
}

async function getMembershipOrThrow(tenantId: string, id: string) {
  const membership = await db.organizationMembership.findUnique({
    where: { userId_organizationId: { userId: id, organizationId: tenantId } },
    include: { user: { select: userSelect } },
  })
  if (!membership) throw new Error('NOT_FOUND: کاربر یافت نشد')
  return membership
}

export async function setUserActive(tenantId: string, id: string, active: boolean) {
  const current = await getMembershipOrThrow(tenantId, id)
  if (!active && current.role === FoundationRole.ADMIN) {
    const activeAdmins = await db.organizationMembership.count({ where: { organizationId: tenantId, role: FoundationRole.ADMIN, active: true } })
    if (activeAdmins <= 1) throw new ManageUserForbiddenError('آخرین مدیر فعال مجموعه را نمی‌توان غیرفعال کرد')
  }
  const updated = await db.organizationMembership.update({ where: { userId_organizationId: { userId: id, organizationId: tenantId } }, data: { active } })
  return { id, fullName: current.user.name, username: current.user.phone ?? current.user.email ?? '', role: current.role === FoundationRole.ADMIN ? Role.ADMIN : Role.OPERATOR, modules: updated.hostingModules, active: updated.active }
}

export async function updateUserAccess(tenantId: string, id: string, data: UpdateUserValues) {
  const current = await getMembershipOrThrow(tenantId, id)
  const nextRole = data.role === Role.ADMIN ? FoundationRole.ADMIN : FoundationRole.OPERATOR
  if (current.role === FoundationRole.ADMIN && nextRole !== FoundationRole.ADMIN) {
    const activeAdmins = await db.organizationMembership.count({ where: { organizationId: tenantId, role: FoundationRole.ADMIN, active: true } })
    if (activeAdmins <= 1) throw new ManageUserForbiddenError('آخرین مدیر فعال مجموعه را نمی‌توان تنزل داد')
  }
  const updated = await db.organizationMembership.update({
    where: { userId_organizationId: { userId: id, organizationId: tenantId } },
    data: { role: nextRole, hostingModules: data.role === Role.OPERATOR ? data.modules : [] },
  })
  return { id, fullName: current.user.name, username: current.user.phone ?? current.user.email ?? '', role: data.role, modules: updated.hostingModules, active: updated.active }
}

export async function updateUserName(tenantId: string, id: string, fullName: string) {
  await getMembershipOrThrow(tenantId, id)
  return db.user.update({ where: { id }, data: { name: fullName }, select: userSelect })
}

export async function updateUserPassword(_tenantId: string, _id: string, _password: string) {
  throw new ManageUserForbiddenError('تغییر رمز حساب‌های بنیاد فقط از مسیر بازیابی رمز توسط خود کاربر انجام می‌شود')
}

export async function deleteUser(tenantId: string, id: string) {
  await getMembershipOrThrow(tenantId, id)
  await db.organizationMembership.delete({ where: { userId_organizationId: { userId: id, organizationId: tenantId } } })
}

export async function getUserOrThrow(tenantId: string, id: string) { return getMembershipOrThrow(tenantId, id) }
