import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { resolveAuthUser } from '@/lib/auth-user';

export interface AuthContext {
  id: string;
  email: string | null;
  role: 'USER' | 'ADMIN' | 'SUPPORT';
  isAdmin: boolean;
}

export async function resolveAuthContext(
  request: NextRequest,
): Promise<AuthContext | null> {
  const authUser = await resolveAuthUser(request);
  if (!authUser?.id) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { role: true },
  });

  const role = dbUser?.role || 'USER';

  return {
    id: authUser.id,
    email: authUser.email,
    role,
    isAdmin: role === 'ADMIN',
  };
}
