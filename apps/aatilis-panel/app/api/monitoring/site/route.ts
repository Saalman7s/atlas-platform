import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';

/**
 * GET /api/monitoring/site?siteId=xxx
 * Get site monitoring stats
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const siteId = searchParams.get('siteId');

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    if (!siteId) {
      return NextResponse.json(
        { error: 'Site ID is required' },
        { status: 400 },
      );
    }

    // Verify ownership
    const site = await prisma.site.findUnique({
      where: { id: siteId },
    });

    if (!site || site.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 },
      );
    }

    // Mock stats (TODO: implement actual monitoring)
    const stats = {
      siteId,
      status: site.status,
      diskUsage: {
        used: Math.floor(Math.random() * 5000),
        total: 50000,
      },
      uptime: 99.99,
      requestsPerDay: Math.floor(Math.random() * 10000),
      avgResponseTime: Math.floor(Math.random() * 500),
      cacheHitRate: site.litespeedCache ? Math.floor(Math.random() * 100) : 0,
      ssl: {
        enabled: site.sslEnabled,
        expiresAt: site.sslExpiresAt,
      },
      lastUpdate: new Date(),
    };

    return NextResponse.json({
      success: true,
      ...stats,
    });
  } catch (error) {
    console.error('Get monitoring stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch monitoring stats' },
      { status: 500 },
    );
  }
}

/**
 * POST /api/monitoring/site
 * Alternative POST endpoint
 */
export async function POST(request: NextRequest) {
  try {
    const { siteId } = await request.json();

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    if (!siteId) {
      return NextResponse.json(
        { error: 'Site ID is required' },
        { status: 400 },
      );
    }

    const site = await prisma.site.findUnique({
      where: { id: siteId },
    });

    if (!site || site.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 },
      );
    }

    // Mock stats
    const stats = {
      siteId,
      status: site.status,
      diskUsage: {
        used: Math.floor(Math.random() * 5000),
        total: 50000,
      },
      uptime: 99.99,
      requestsPerDay: Math.floor(Math.random() * 10000),
      avgResponseTime: Math.floor(Math.random() * 500),
      cacheHitRate: site.litespeedCache ? Math.floor(Math.random() * 100) : 0,
    };

    return NextResponse.json({
      success: true,
      ...stats,
    });
  } catch (error) {
    console.error('Get monitoring stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 },
    );
  }
}
