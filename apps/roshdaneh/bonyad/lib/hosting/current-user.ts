import { hasLevelTwo } from '@/lib/governance/level-two'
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

export async function currentUser(): Promise<CurrentUser | null> {
  const session = await getServerSession(authOptions)
  const sessionUser = session?.user
  if (!sessionUser?.id) return null

  const isPlatformAdmin = sessionUser.actualRole === 'SUPER_ADMIN' && await hasLevelTwo(sessionUser.id)
  let tenantId: string | undefined
  let role: Role = Role.OPERATOR
  let modules: Module[] = []

  if (isPlatformAdmin) {
    const organization = await db.organization.findFirst({
      where: { id: sessionUser.organizationId || undefined, active: true },
      select: { id: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    })
    tenantId = organization?.id
    role = Role.SUPERADMIN
  } else {
    const membership = await db.organizationMembership.findFirst({
      where: {
        userId: sessionUser.id,
        organizationId: sessionUser.organizationId || undefined,
        active: true,
        organization: { active: true },
      },
      select: { organizationId: true, role: true, hostingModules: true },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    })
    if (membership) {
      tenantId = membership.organizationId
      const admin = membership.role === 'ADMIN' || membership.role === 'SUPER_ADMIN'
      role = admin && await hasLevelTwo(sessionUser.id) ? Role.ADMIN : Role.OPERATOR
      modules = membership.hostingModules
    }
  }

  return {
    id: sessionUser.id,
    name: sessionUser.name ?? '',
    username: sessionUser.phone ?? sessionUser.email ?? '',
    role,
    modules: role === Role.OPERATOR ? modules : [Module.RECEPTION, Module.GATE, Module.DEPOSIT],
    tenantId: role !== Role.OPERATOR || modules.length > 0 ? tenantId : undefined,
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
  return Boolean(user.tenantId) && (user.role === Role.SUPERADMIN || user.role === Role.ADMIN || user.modules.includes(module))
}

export async function requireModule(module: Module): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!hasModuleAccess(user, module)) redirect('/dashboard/hosting/no-access')
  return user
}
