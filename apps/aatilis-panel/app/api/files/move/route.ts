import { NextRequest, NextResponse } from 'next/server';
import { getFileManagerService } from '@/lib/file-manager';
import {
  getFileManagerAuthContext,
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
    const { serverId, sourcePath, destinationPath, overwrite, baseDir } = body;

    // 3. اعتبارسنجی ورودی
    if (!serverId) return NextResponse.json({ error: 'serverId is required' }, { status: 400 });
    if (!sourcePath) return NextResponse.json({ error: 'sourcePath is required' }, { status: 400 });
    if (!destinationPath) return NextResponse.json({ error: 'destinationPath is required' }, { status: 400 });

    // 4. بررسی دسترسی برای هر دو مسیر
    const authCheck = await checkDualPathAuthorization(
      authContext,
      sourcePath,
      destinationPath,
      baseDir ?? null,
      serverId
    );

    if (!authCheck.authorized) {
      return NextResponse.json(
        { error: 'Forbidden', reason: authCheck.reason },
        { status: 403 }
      );
    }

    // 5. انجام عملیات
    const service = await getFileManagerService(serverId);
    await service.move({
      serverId,
      sourcePath,
      destinationPath,
      baseDir: baseDir ?? null,
      ...(overwrite !== undefined && { overwrite }),
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
