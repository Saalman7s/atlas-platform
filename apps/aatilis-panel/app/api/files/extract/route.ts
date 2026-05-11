import { NextRequest, NextResponse } from 'next/server';
import { getFileManagerService } from '@/lib/file-manager';
import {
  getFileManagerAuthContext,
  checkPathAuthorization,
  checkDualPathAuthorization
} from '@/lib/file-manager/authorization';

export async function POST(req: NextRequest) {
  try {
    // 1. احراز هویت
    const authContext = await getFileManagerAuthContext(req);
    if (!authContext) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. دریافت پارامترها
    const body = await req.json();
    const { serverId, archivePath, destinationPath, stripComponents, baseDir } = body;

    // 3. اعتبارسنجی ورودی
    if (!serverId) return NextResponse.json({ error: 'serverId is required' }, { status: 400 });
    if (!archivePath) return NextResponse.json({ error: 'archivePath is required' }, { status: 400 });
    if (!destinationPath) return NextResponse.json({ error: 'destinationPath is required' }, { status: 400 });

    // 4. بررسی دسترسی (archivePath: read، destinationPath: write)
    const sourceCheck = await checkPathAuthorization(authContext, {
      targetPath: archivePath,
      baseDir: baseDir ?? null,
      serverId,
      operation: 'read'
    });

    if (!sourceCheck.authorized) {
      return NextResponse.json(
        { error: 'Forbidden', reason: sourceCheck.reason },
        { status: 403 }
      );
    }

    const destCheck = await checkPathAuthorization(authContext, {
      targetPath: destinationPath,
      baseDir: baseDir ?? null,
      serverId,
      operation: 'write'
    });

    if (!destCheck.authorized) {
      return NextResponse.json(
        { error: 'Forbidden', reason: destCheck.reason },
        { status: 403 }
      );
    }

    // 5. انجام عملیات
    const service = await getFileManagerService(serverId);
    await service.extract({
      serverId,
      archivePath,
      destinationPath,
      baseDir: baseDir ?? undefined,
      ...(stripComponents !== undefined && { stripComponents }),
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
