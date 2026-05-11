import { NextRequest, NextResponse } from 'next/server';
import { getFileManagerService } from '@/lib/file-manager';
import {
  getFileManagerAuthContext,
  checkPathAuthorization
} from '@/lib/file-manager/authorization';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const authContext = await getFileManagerAuthContext(req);
    if (!authContext) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const serverId = searchParams.get('serverId');
    const path = searchParams.get('path');
    const baseDir = searchParams.get('baseDir') ?? undefined;

    if (!serverId) return NextResponse.json({ error: 'serverId is required' }, { status: 400 });
    if (!path) return NextResponse.json({ error: 'path is required' }, { status: 400 });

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

    const service = await getFileManagerService(serverId);
    const content = await service.readFile({
      serverId,
      path,
      baseDir,
      encoding: 'base64',
    });

    const buffer = Buffer.from(content, 'base64');
    const fileName = path.split('/').pop() || 'download';

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(fileName)}"`,
        'Content-Length': String(buffer.length),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
