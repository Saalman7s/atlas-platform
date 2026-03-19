import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"
import { getUserPermissions } from "@/lib/rbac"

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  }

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
      organization: { select: { id: true, name: true, code: true } },
    },
  })

  if (!user || !user.isActive) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 })
  }

  const permissions = getUserPermissions(user.role)
  return NextResponse.json({ ...user, permissions })
}
