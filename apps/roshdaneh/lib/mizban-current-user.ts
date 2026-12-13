import { getServerSession } from 'next-auth/next'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { mizbanDb, Role, Module } from '@/lib/mizban-db'

export type CurrentUser = {
  id: string
  name: string
  username: string
  role: Role
  modules: Module[]
  tenantId?: string
}

type LegacyMizbanAccess =
  | { user: CurrentUser; tenant: { id: string; name: string } | null }
  | { error: 'Unauthorized' | 'Forbidden'; status: 401 | 403 }

export async function getLegacyMizbanAccess(): Promise<LegacyMizbanAccess> {
  const session = await getServerSession(authOptions)
  const id = session?.user?.id
  if (!id) return { error: 'Unauthorized', status: 401 }

  // شناسه‌های کاربری میزبان قدیمی با حساب اجتماعی نگاشت ندارند.
  const account = await db.user.findUnique({
    where: { id },
    select: { isSuperuser: true, isActive: true, accountStatus: true, displayName: true, username: true },
  })
  if (!account?.isSuperuser || !account.isActive || account.accountStatus !== 'active') {
    return { error: 'Forbidden', status: 403 }
  }

  const tenant = await mizbanDb.tenant.findFirst({
    where: { active: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, name: true },
  })
  return {
    tenant,
    user: {
      id,
      name: account.displayName ?? account.username,
      username: account.username,
      role: Role.ADMIN,
      modules: [],
      tenantId: tenant?.id,
    },
  }
}

export async function currentUser(): Promise<CurrentUser | null> {
  const access = await getLegacyMizbanAccess()
  return 'user' in access ? access.user : null
}

export async function requireAuth(): Promise<CurrentUser> {
  const access = await getLegacyMizbanAccess()
  if ('user' in access) return access.user
  redirect(access.status === 401 ? '/login' : '/dashboard/hosting/no-access')
}

export async function requireRole(roles: Role[]): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!roles.includes(user.role)) redirect('/dashboard/hosting/no-access')
  return user
}

export function hasModuleAccess(user: CurrentUser, module: Module): boolean {
  return user.role === Role.ADMIN || user.role === Role.SUPERADMIN || user.modules.includes(module)
}

export async function requireModule(module: Module): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!hasModuleAccess(user, module)) redirect('/dashboard/hosting/no-access')
  return user
}
