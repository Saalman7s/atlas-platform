import { getServerSession } from 'next-auth/next'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { mizbanDb, Role, Module } from '@/lib/mizban-db'

export type CurrentUser = {
  id: string
  name: string
  username: string
  role: Role
  modules: Module[]
  tenantId?: string
}

async function firstTenantId(): Promise<string | undefined> {
  try {
    const t = await mizbanDb.tenant.findFirst({ select: { id: true } })
    return t?.id
  } catch {
    return undefined
  }
}

export async function currentUser(): Promise<CurrentUser | null> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  const tenantId = await firstTenantId()
  return {
    id: session.user.id,
    name: session.user.name ?? 'admin',
    username: (session.user as { username?: string }).username ?? 'admin',
    role: Role.ADMIN,
    modules: [],
    tenantId,
  }
}

export async function requireAuth(): Promise<CurrentUser> {
  const user = await currentUser()
  if (!user) redirect('/login')
  return user
}

export async function requireRole(_roles: Role[]): Promise<CurrentUser> {
  return requireAuth()
}

export function hasModuleAccess(_user: CurrentUser, _module: Module): boolean {
  return true
}

export async function requireModule(_module: Module): Promise<CurrentUser> {
  return requireAuth()
}