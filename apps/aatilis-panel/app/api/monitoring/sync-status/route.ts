import { NextRequest, NextResponse } from 'next/server';
import { resolveAuthContext } from '@/lib/authz';
import { getSyncStatus } from '@/services/monitoring-service';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  const auth = await resolveAuthContext(request);

  if (!auth?.id || !auth.isAdmin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const status = getSyncStatus();
  return NextResponse.json({ success: true, status });
}
