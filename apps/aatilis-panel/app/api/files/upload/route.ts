import { NextRequest, NextResponse } from 'next/server';
import { getFileManagerService } from '@/lib/file-manager';
import {
  getFileManagerAuthContext,
  checkPathAuthorization
} from '@/lib/file-manager/authorization';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    // 1. احراز هویت
    const authContext = await getFileManagerAuthContext(req);
    if (!authContext) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. دریافت پارامترها
    const form = await req.formData();
    const serverId = form.get('serverId') as string;
    const path = (form.get('destinationPath') as string) || (form.get('path') as string) || '/';
    const file = form.get('file') as File;
    const baseDir = (form.get('baseDir') as string) ?? undefined;

    // 3. اعتبارسنجی ورودی
    if (!serverId || !file) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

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
    const buffer = Buffer.from(await file.arrayBuffer());
    const target = `${path}/${file.name}`.replace('//', '/');

    await service.writeFile({
      serverId,
      path: target,
      content: buffer.toString('base64'),
      encoding: 'base64',
      createDirs: true,
      baseDir,
    });

    return NextResponse.json({ success: true, name: file.name });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
