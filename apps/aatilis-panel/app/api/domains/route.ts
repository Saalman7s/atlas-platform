import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';

/**
 * GET /api/domains
 * List all domains belonging to the authenticated user
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const domains = await prisma.domain.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        domain: true,
        status: true,
        registrar: true,
        expiresAt: true,
        autoRenew: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ domains });
  } catch (error) {
    console.error('Domains list error:', error);
    return NextResponse.json({ error: 'خطا در دریافت لیست دامنه‌ها' }, { status: 500 });
  }
}
