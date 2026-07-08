import { getServerSession } from 'next-auth/next'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { Role, Module } from '@/lib/db'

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
  if (!session?.user?.id) return null
  return session.user
}

export async function requireAuth(): Promise<CurrentUser> {
  const user = await currentUser()
  if (!user) redirect('/login')
  return user
}

export async function requireRole(roles: Role[]): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!roles.includes(user.role)) throw new Error('FORBIDDEN')
  return user
}

/** ADMIN/SUPERADMIN همیشه به همه‌ی ماژول‌ها دسترسی دارند؛ OPERATOR فقط به ماژول‌های واگذارشده‌اش */
export function hasModuleAccess(user: CurrentUser, module: Module): boolean {
  if (user.role === Role.SUPERADMIN || user.role === Role.ADMIN) return true
  return user.modules.includes(module)
}

export async function requireModule(module: Module): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!hasModuleAccess(user, module)) throw new Error('FORBIDDEN')
  return user
}
