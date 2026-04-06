import { getServerSession } from "next-auth/next"
import { redirect } from "next/navigation"
import type { AuthOptions } from "next-auth"
import { AtlasRole } from "./types"

export async function currentUser(authOptions: AuthOptions) {
  const session = await getServerSession(authOptions)
  const id = (session?.user as { id?: string } | undefined)?.id
  if (!id) return null
  return session!.user as { id: string; name: string; email: string; phone?: string; role: AtlasRole; organizationId?: string; isActive?: boolean; lastLoginAt?: string }
}

export async function requireAuth(authOptions: AuthOptions) {
  const user = await currentUser(authOptions)
  if (!user) redirect("/login")
  return user
}

export async function requireRole(authOptions: AuthOptions, roles: AtlasRole[]) {
  const user = await requireAuth(authOptions)
  if (!roles.includes(user.role as AtlasRole)) throw new Error("FORBIDDEN")
  return user
}
