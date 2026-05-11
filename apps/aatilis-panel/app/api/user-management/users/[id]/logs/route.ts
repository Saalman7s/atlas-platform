import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/aatilis-client';
import { getServerSession } from 'next-auth/next';
import { prisma } from '@/lib/prisma';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '10', 10);
  const query = searchParams.get('query') || '';
  const sortField = searchParams.get('sort') || 'createdAt';
  const sortDirection = searchParams.get('dir') === 'desc' ? 'desc' : 'asc';
  const createdAtFrom = searchParams.get('createdAtFrom');
  const createdAtTo = searchParams.get('createdAtTo');

  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json(
        { message: 'Unauthorized request' },
        { status: 401 },
      );
    }

    if (session.user.role !== 'ADMIN') {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
    }

    const dateFilter =
      createdAtFrom || createdAtTo
        ? [
            {
              createdAt: {
                ...(createdAtFrom ? { gte: new Date(createdAtFrom) } : {}),
                ...(createdAtTo ? { lte: new Date(createdAtTo) } : {}),
              },
            },
          ]
        : [];

    const where = {
      AND: [
        { userId: id },
        ...dateFilter,
        {
          OR: [
            { action: { contains: query, mode: 'insensitive' as const } },
            { entity: { contains: query, mode: 'insensitive' as const } },
            { entityId: { contains: query, mode: 'insensitive' as const } },
            { ipAddress: { contains: query, mode: 'insensitive' as const } },
          ],
        },
      ],
    };

    const totalCount = await prisma.activityLog.count({ where });

    const orderBy =
      sortField === 'user_name'
        ? { userId: sortDirection as Prisma.SortOrder }
        : { [sortField]: sortDirection as Prisma.SortOrder };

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
        createdAt: true,
        ipAddress: true,
        userId: true,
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
