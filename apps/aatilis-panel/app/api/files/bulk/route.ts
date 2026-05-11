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
    const { serverId, operation, paths, baseDir, ...rest } = body;

    // 3. اعتبارسنجی ورودی
    if (!serverId) return NextResponse.json({ error: 'serverId is required' }, { status: 400 });
    if (!operation) return NextResponse.json({ error: 'operation is required' }, { status: 400 });
    if (!paths || !Array.isArray(paths) || paths.length === 0) {
      return NextResponse.json({ error: 'paths array is required' }, { status: 400 });
    }

    // 4. بررسی دسترسی برای همه مسیرها
    const operationType = operation === 'delete' ? 'write' : 'read';
    
    for (const path of paths) {
      const authCheck = await checkPathAuthorization(authContext, {
        targetPath: path,
        baseDir: baseDir ?? null,
        serverId,
        operation: operationType
      });

      if (!authCheck.authorized) {
        return NextResponse.json(
          { error: 'Forbidden', reason: authCheck.reason, path },
          { status: 403 }
        );
      }
    }

    // 5. انجام عملیات
    const service = await getFileManagerService(serverId);
    const result = await service.bulkOperation({
      serverId,
      operation,
      paths,
      baseDir: baseDir ?? undefined,
      ...rest
    });

    return NextResponse.json({ result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
