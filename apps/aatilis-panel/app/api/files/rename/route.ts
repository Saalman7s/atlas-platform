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
    const { serverId, oldPath, newPath, baseDir } = body;

    // 3. اعتبارسنجی ورودی
    if (!serverId) return NextResponse.json({ error: 'serverId is required' }, { status: 400 });
    if (!oldPath) return NextResponse.json({ error: 'oldPath is required' }, { status: 400 });
    if (!newPath) return NextResponse.json({ error: 'newPath is required' }, { status: 400 });

    // 4. بررسی دسترسی (هر دو مسیر)
    const authCheck = await checkDualPathAuthorization(
      authContext,
      oldPath,
      newPath,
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
    await service.rename({
      serverId,
      oldPath,
      newPath,
      baseDir: baseDir ?? undefined
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
