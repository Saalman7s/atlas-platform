import { NextRequest, NextResponse } from 'next/server';
import { getFileManagerService } from '@/lib/file-manager';
import {
  getFileManagerAuthContext,
  checkPathAuthorization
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
    const { serverId, path, content, encoding, createDirs, baseDir } = body;

    // 3. اعتبارسنجی ورودی
    if (!serverId) return NextResponse.json({ error: 'serverId is required' }, { status: 400 });
    if (!path) return NextResponse.json({ error: 'path is required' }, { status: 400 });
    if (content === undefined) return NextResponse.json({ error: 'content is required' }, { status: 400 });

    // 4. بررسی دسترسی
    const authCheck = await checkPathAuthorization(authContext, {
      targetPath: path,
      baseDir: baseDir ?? null,
      serverId,
      operation: 'write'
    });

    if (!authCheck.authorized) {
      return NextResponse.json(
        { error: 'Forbidden', reason: authCheck.reason },
        { status: 403 }
      );
    }

    // 5. انجام عملیات
    const service = await getFileManagerService(serverId);
    await service.writeFile({
      serverId,
      path,
      content,
      baseDir: baseDir ?? null,
      ...(encoding && { encoding }),
      ...(createDirs !== undefined && { createDirs }),
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
