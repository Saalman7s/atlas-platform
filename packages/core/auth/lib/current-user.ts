import { getServerSession } from "next-auth/next"
import { redirect } from "next/navigation"
import { authOptions } from "./auth"
import { prisma as db } from "@atlas/database"
import { AtlasRole } from "./types"

type CurrentUserDb = {
  user: {
    findUnique(args: {
      where: { id: string };
      select: {
        id: true;
        name: true;
        email: true;
        phone: true;
        role: true;
        organizationId: true;
        isActive: true;
        lastLoginAt: true;
        createdAt: true;
        organization: { select: { id: true; name: true; code: true } };
      };
    }): Promise<{
      id: string;
      name: string;
      email: string;
      phone: string | null;
      role: AtlasRole;
      organizationId: string | null;
      isActive: boolean;
      lastLoginAt: Date | null;
      createdAt: Date;
      organization: { id: string; name: string; code: string } | null;
    } | null>;
  };
}

type SessionUser = {
  id: string;
};

const currentUserDb = db as unknown as CurrentUserDb

export async function currentUser() {
  const session = await getServerSession(authOptions)
  const sessionUser = session?.user as SessionUser | undefined
  if (!sessionUser?.id) return null

  const user = await currentUserDb.user.findUnique({
    where: { id: sessionUser.id },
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
  if (!user) redirect("/login")
  if (!user.isActive) redirect("/login")
  return user
}

export async function requireRole(roles: AtlasRole[]) {
  const user = await requireAuth()
  if (!roles.includes(user.role)) throw new Error("FORBIDDEN")
  return user
}
