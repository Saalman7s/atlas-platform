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
    const searchPath = searchParams.get('searchPath') || '/';
    const pattern = searchParams.get('pattern');
    const type = searchParams.get('type') as 'file' | 'directory' | 'both' | null;
    const maxDepth = searchParams.get('maxDepth');
    const maxResults = searchParams.get('maxResults');
    const caseSensitive = searchParams.get('caseSensitive') === 'true';
    const useRegex = searchParams.get('useRegex') === 'true';
    const baseDir = searchParams.get('baseDir') ?? undefined;

    // 3. اعتبارسنجی ورودی
    if (!serverId) return NextResponse.json({ error: 'serverId is required' }, { status: 400 });
    if (!pattern) return NextResponse.json({ error: 'pattern is required' }, { status: 400 });

    // 4. بررسی دسترسی
    const authCheck = await checkPathAuthorization(authContext, {
      targetPath: searchPath,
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
    const results = await service.search({
      serverId,
      searchPath,
      pattern,
      baseDir,
      ...(type && { type }),
      ...(maxDepth && { maxDepth: parseInt(maxDepth) }),
      ...(maxResults && { maxResults: parseInt(maxResults) }),
      caseSensitive,
      useRegex,
    });

    return NextResponse.json({ results });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
