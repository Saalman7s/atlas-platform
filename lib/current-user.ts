import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import { Role } from "@prisma/client"

export async function currentUser() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      organizationId: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      organization: { select: { id: true, name: true, code: true } },
    },
  })

  return user
}

export async function requireAuth() {
  const user = await currentUser()
  if (!user) throw new Error("UNAUTHORIZED")
  if (!user.isActive) throw new Error("ACCOUNT_DISABLED")
  return user
}

export async function requireRole(roles: Role[]) {
  const user = await requireAuth()
  if (!roles.includes(user.role)) throw new Error("FORBIDDEN")
  return user
}
