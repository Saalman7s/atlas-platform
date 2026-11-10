import { getServerSession } from "next-auth/next"
import { redirect } from "next/navigation"
import type { AuthOptions } from "next-auth"
import { AtlasRole } from "./types"

export async function currentUser<TRole extends string = AtlasRole>(authOptions: AuthOptions) {
  const session = await getServerSession(authOptions)
  const id = (session?.user as { id?: string } | undefined)?.id
  if (!id) return null
  return session!.user as unknown as { id: string; name: string; email: string; phone?: string; role: TRole; organizationId?: string; isActive?: boolean; lastLoginAt?: string }
}

export async function requireAuth<TRole extends string = AtlasRole>(authOptions: AuthOptions) {
  const user = await currentUser<TRole>(authOptions)
  if (!user) redirect("/login")
  return user
}

export async function requireRole<TRole extends string = AtlasRole>(authOptions: AuthOptions, roles: TRole[]) {
  const user = await requireAuth<TRole>(authOptions)
  if (!roles.includes(user.role)) throw new Error("FORBIDDEN")
  return user
}
