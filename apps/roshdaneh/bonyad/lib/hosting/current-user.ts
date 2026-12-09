import { getServerSession } from 'next-auth/next'
import { redirect } from 'next/navigation'
import { authOptions } from '@/bonyad/lib/auth'
import { db, Role, Module } from '@/bonyad/lib/hosting/db'

export type CurrentUser = {
  id: string
  name: string
  username: string
  role: Role
  modules: Module[]
  tenantId?: string
}

function normalizedRole(actualRole: string | undefined, role: string | undefined): Role {
  if (actualRole === 'SUPER_ADMIN' || role === 'SUPER_ADMIN') return Role.SUPERADMIN
  if (role === 'ADMIN') return Role.ADMIN
  return Role.OPERATOR
}

export async function currentUser(): Promise<CurrentUser | null> {
  const session = await getServerSession(authOptions)
  const sessionUser = session?.user as (NonNullable<typeof session>['user'] & { id: string; organizationId?: string; actualRole?: string }) | undefined
  if (!sessionUser?.id) return null
  const role = normalizedRole(sessionUser.actualRole, sessionUser.role)
  let organizationId = sessionUser.organizationId
  if (!organizationId && role === Role.SUPERADMIN) {
    const organization = await db.organization.findFirst({
      where: { active: true },
      select: { id: true },
      orderBy: { name: 'asc' },
    })
    organizationId = organization?.id
  } else if (!organizationId) {
    const membership = await db.organizationMembership.findFirst({
      where: { userId: sessionUser.id, active: true, organization: { active: true } },
      select: { organizationId: true },
      orderBy: { createdAt: 'asc' },
    })
    organizationId = membership?.organizationId
  }
  const membership = organizationId && role !== Role.SUPERADMIN
    ? await db.organizationMembership.findUnique({
        where: { userId_organizationId: { userId: sessionUser.id, organizationId } },
        select: { hostingModules: true, active: true, organization: { select: { active: true } } },
      })
    : null
  if (membership && (!membership.active || !membership.organization.active)) return null
  return {
    id: sessionUser.id,
    name: sessionUser.name ?? '',
    username: sessionUser.phone ?? sessionUser.email ?? '',
    role,
    modules: role === Role.ADMIN || role === Role.SUPERADMIN ? [Module.RECEPTION, Module.GATE, Module.DEPOSIT] : membership?.hostingModules ?? [],
    tenantId: organizationId,
  }
}

export async function requireAuth(): Promise<CurrentUser> {
  const user = await currentUser()
  if (!user) redirect('/login')
  return user
}

export async function requireRole(roles: Role[]): Promise<CurrentUser> {
  const user = await requireAuth()
  if (user.role === Role.SUPERADMIN && roles.includes(Role.ADMIN)) return user
  // کاربر بدون نقش یا مجموعه باید پیام «دسترسی ندارید» ببیند، نه خطای ۵۰۰.
  if (!roles.includes(user.role)) redirect('/dashboard/hosting/no-access')
  return user
}

export function hasModuleAccess(user: CurrentUser, module: Module): boolean {
  return user.role === Role.SUPERADMIN || user.role === Role.ADMIN || user.modules.includes(module)
}

export async function requireModule(module: Module): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!hasModuleAccess(user, module)) redirect('/dashboard/hosting/no-access')
  return user
}
