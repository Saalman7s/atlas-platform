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
    const { serverId, paths, destinationPath, format, baseDir } = body;

    // 3. اعتبارسنجی ورودی
    if (!serverId) return NextResponse.json({ error: 'serverId is required' }, { status: 400 });
    if (!paths || !Array.isArray(paths)) return NextResponse.json({ error: 'paths (array) is required' }, { status: 400 });
    if (!destinationPath) return NextResponse.json({ error: 'destinationPath is required' }, { status: 400 });
    if (!format) return NextResponse.json({ error: 'format is required' }, { status: 400 });

    // 4. بررسی دسترسی برای همه مسیرهای source
    for (const path of paths) {
      const authCheck = await checkDualPathAuthorization(
        authContext,
        path,
        destinationPath,
        baseDir ?? null,
        serverId
      );

      if (!authCheck.authorized) {
        return NextResponse.json(
          { error: 'Forbidden', reason: authCheck.reason, path },
          { status: 403 }
        );
      }
    }

    // 4b. بررسی دسترسی write برای destinationPath
    const destAuthCheck = await checkPathAuthorization(authContext, {
      targetPath: destinationPath,
      baseDir: baseDir ?? null,
      serverId,
      operation: 'write'
    });

    if (!destAuthCheck.authorized) {
      return NextResponse.json(
        { error: 'Forbidden', reason: destAuthCheck.reason },
        { status: 403 }
      );
    }

    // 5. انجام عملیات
    const service = await getFileManagerService(serverId);
    await service.compress({
      serverId,
      paths,
      destinationPath,
      format,
      baseDir: baseDir ?? undefined
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
