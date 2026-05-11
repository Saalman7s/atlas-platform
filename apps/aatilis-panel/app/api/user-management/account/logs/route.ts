import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/aatilis-client';
import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json(
      { message: 'Unauthorized request' },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '10', 10);
  const query = searchParams.get('query') || '';
  const sortField = searchParams.get('sort') || 'createdAt';
  const sortDirection = searchParams.get('dir') === 'desc' ? 'desc' : 'asc';
  const createdAtFrom = searchParams.get('createdAtFrom');
  const createdAtTo = searchParams.get('createdAtTo');
  const userId = session.user.id;

  try {
    const dateFilter = createdAtFrom || createdAtTo
      ? {
          createdAt: {
            ...(createdAtFrom ? { gte: new Date(createdAtFrom) } : {}),
            ...(createdAtTo ? { lte: new Date(createdAtTo) } : {}),
          },
        }
      : {};

    const searchFilter = query
      ? {
          OR: [
            { action: { contains: query, mode: 'insensitive' as const } },
            { entity: { contains: query, mode: 'insensitive' as const } },
            { entityId: { contains: query, mode: 'insensitive' as const } },
            { ipAddress: { contains: query, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const where = { userId, ...dateFilter, ...searchFilter };

    const totalCount = await prisma.activityLog.count({ where });

    const orderBy = { [sortField]: sortDirection as Prisma.SortOrder };

    const logs = await prisma.activityLog.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy,
      select: {
        id: true,
        action: true,
        entity: true,
        entityId: true,
        ipAddress: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      data: logs,
      pagination: { total: totalCount, page, limit },
    });
  } catch {
    return NextResponse.json(
      { message: 'Oops! Something went wrong. Please try again in a moment.' },
      { status: 500 },
    );
  }
}
