import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';
import { restoreBackup } from '@/services/backup-service';

export const runtime = 'nodejs';

/**
 * POST /api/backups/restore
 * Restore a backup
 */
export async function POST(request: NextRequest) {
  try {
    const { backupId, siteId } = await request.json();

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 },
      );
    }

    if (!backupId || !siteId) {
      return NextResponse.json(
        { error: 'Backup ID and Site ID are required' },
        { status: 400 },
      );
    }

    // Verify ownership of site
    const site = await prisma.site.findUnique({
      where: { id: siteId },
    });

    if (!site || site.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 },
      );
    }

    // Verify backup belongs to this site
    const backup = await prisma.backup.findUnique({
      where: { id: backupId },
    });

    if (!backup || backup.siteId !== siteId) {
      return NextResponse.json(
        { error: 'Backup not found' },
        { status: 404 },
      );
    }

    if (!backup.s3Key || !backup.s3Bucket) {
      return NextResponse.json(
        { error: 'این پشتیبان فایل واقعی ندارد و قابل بازیابی نیست' },
        { status: 400 },
      );
    }

    const result = await restoreBackup(
      {
        id: site.id,
        aaPanelSiteName: site.aaPanelSiteName,
        dbName: site.dbName,
        dbUser: site.dbUser,
        dbPassword: site.dbPassword,
        serverId: site.serverId,
      },
      {
        type: backup.type,
        s3Key: backup.s3Key,
        s3Bucket: backup.s3Bucket,
      },
    );

    if (!result.success) {
      return NextResponse.json(
        { error: `بازیابی با خطا مواجه شد: ${result.error}` },
        { status: 502 },
      );
    }

    return NextResponse.json({
      success: true,
      backup,
      message: 'بازیابی با موفقیت انجام شد',
    });
  } catch (error) {
    console.error('Restore backup error:', error);
    return NextResponse.json(
      { error: 'Failed to restore backup' },
      { status: 500 },
    );
  }
}
