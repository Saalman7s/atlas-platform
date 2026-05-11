import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';

/**
 * GET /api/marketplace/plugins
 * Get all available plugins
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');

    const whereCondition: any = {
      isLocal: true, // Only local plugins
    };

    if (search) {
      whereCondition.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const plugins = await prisma.plugin.findMany({
      where: whereCondition,
      select: {
        id: true,
        name: true,
        slug: true,
        version: true,
        price: true,
        thumbnail: true,
        description: true,
        downloads: true,
        createdAt: true,
      },
      orderBy: { downloads: 'desc' },
    });

    return NextResponse.json({
      success: true,
      plugins,
      count: plugins.length,
    });
  } catch (error) {
    console.error('Get plugins error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch plugins' },
      { status: 500 },
    );
  }
}
