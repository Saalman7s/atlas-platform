import { getServerSession } from 'next-auth/next'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import { RoleKey } from '@/lib/db'

export type CurrentUser = {
  id: string
  name: string
  mobile: string
  tenantId: string
  membershipId: string
  roleKey: RoleKey
  tier: string
}

export async function currentUser(): Promise<CurrentUser | null> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  return session.user as unknown as CurrentUser
}

export async function requireAuth(): Promise<CurrentUser> {
  const user = await currentUser()
  if (!user) redirect('/login')
  return user
}

export async function requireRole(roles: RoleKey[]): Promise<CurrentUser> {
  const user = await requireAuth()
  if (!roles.includes(user.roleKey)) throw new Error('FORBIDDEN')
  return user
}
