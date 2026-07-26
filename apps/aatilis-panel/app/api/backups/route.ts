import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';
import { createBackup } from '@/services/backup-service';

export const runtime = 'nodejs';

/**
 * GET /api/backups?siteId=xxx
 * Get all backups for a site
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

    // Get backups
    const backups = await prisma.backup.findMany({
      where: { siteId },
      select: {
        id: true,
        type: true,
        size: true,
        path: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      siteId,
      backups,
      count: backups.length,
    });
  } catch (error) {
    console.error('Get backups error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch backups' },
      { status: 500 },
    );
  }
}

/**
 * POST /api/backups/create
 * Create a new backup
 */
export async function POST(request: NextRequest) {
  try {
    const { siteId, type = 'FULL' } = await request.json();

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

    const backupType = type as 'FULL' | 'FILES' | 'DATABASE';

    // رکورد اولیه با وضعیت IN_PROGRESS
    let backup = await prisma.backup.create({
      data: {
        siteId,
        type: backupType,
        path: '',
        size: 0,
        status: 'IN_PROGRESS',
      },
    });

    const result = await createBackup(
      {
        id: site.id,
        aaPanelSiteName: site.aaPanelSiteName,
        dbName: site.dbName,
        dbUser: site.dbUser,
        dbPassword: site.dbPassword,
        serverId: site.serverId,
      },
      backupType,
    );

    if (!result.success) {
      backup = await prisma.backup.update({
        where: { id: backup.id },
        data: { status: 'FAILED' },
      });
      return NextResponse.json(
        { error: `پشتیبان‌گیری با خطا مواجه شد: ${result.error}`, backup },
        { status: 502 },
      );
    }

    backup = await prisma.backup.update({
      where: { id: backup.id },
      data: {
        status: 'COMPLETED',
        size: result.sizeMB ?? 0,
        path: result.s3Key ?? '',
        s3Key: result.s3Key,
        s3Bucket: result.s3Bucket,
      },
    });

    return NextResponse.json({
      success: true,
      backup,
      message: 'پشتیبان با موفقیت ساخته شد',
    });
  } catch (error) {
    console.error('Create backup error:', error);
    return NextResponse.json(
      { error: 'Failed to create backup' },
      { status: 500 },
    );
  }
}
