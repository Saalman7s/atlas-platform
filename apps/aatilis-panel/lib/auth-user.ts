import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { getToken } from 'next-auth/jwt';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';

export interface AuthUser {
  id: string;
  email: string | null;
}

/**
 * Resolve authenticated user with multiple strategies:
 * 1) next-auth server session
 * 2) next-auth JWT token from cookies
 * 3) optional dev fallback via ADMIN_DEV_EMAIL
 */
export async function resolveAuthUser(request: NextRequest): Promise<AuthUser | null> {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    return {
      id: session.user.id,
      email: session.user.email || null,
    };
  }

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (token?.id) {
    return {
      id: String(token.id),
      email: token.email ? String(token.email) : null,
    };
  }

  const explicitFallbackEmail = process.env.ADMIN_DEV_EMAIL;
  const isDev = process.env.NODE_ENV !== 'production';
  const fallbackEmail = explicitFallbackEmail || (isDev ? 'admin@aatilis.ir' : '');

  if (fallbackEmail) {
    const user = await prisma.user.findUnique({
      where: { email: fallbackEmail.toLowerCase() },
      select: { id: true, email: true },
    });
    if (user) {
      return {
        id: user.id,
        email: user.email,
      };
    }
  }

  return null;
}
