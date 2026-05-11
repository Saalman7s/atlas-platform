import { NextRequest, NextResponse } from 'next/server';
import { getFileManagerService } from '@/lib/file-manager';
import {
  getFileManagerAuthContext,
  checkPathAuthorization
} from '@/lib/file-manager/authorization';

export async function GET(req: NextRequest) {
  try {
    // 1. احراز هویت
    const authContext = await getFileManagerAuthContext(req);
    if (!authContext) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. دریافت پارامترها
    const { searchParams } = new URL(req.url);
    const serverId = searchParams.get('serverId');
    const path = searchParams.get('path');
    const baseDir = searchParams.get('baseDir') ?? undefined;
    const encoding = searchParams.get('encoding') as 'utf8' | 'base64' | 'binary' | null;

    // 3. اعتبارسنجی ورودی
    if (!serverId) return NextResponse.json({ error: 'serverId is required' }, { status: 400 });
    if (!path) return NextResponse.json({ error: 'path is required' }, { status: 400 });

    // 4. بررسی دسترسی
    const authCheck = await checkPathAuthorization(authContext, {
      targetPath: path,
      baseDir: baseDir ?? null,
      serverId,
      operation: 'read'
    });

    if (!authCheck.authorized) {
      return NextResponse.json(
        { error: 'Forbidden', reason: authCheck.reason },
        { status: 403 }
      );
    }

    // 5. انجام عملیات
    const service = await getFileManagerService(serverId);
    const content = await service.readFile({
      serverId,
      path,
      baseDir,
      ...(encoding && { encoding }),
    });

    return NextResponse.json({ content });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
