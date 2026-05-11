/**
 * POST /api/sites/sync
 * فقط admin - trigger دستی sync از aaPanel
 */

import { NextRequest, NextResponse } from 'next/server';
import { resolveAuthContext } from '@/lib/authz';
import { syncSitesForAdmin } from '@/lib/site-sync';
import { systemLog } from '@/services/system-log';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveAuthContext(request);

    if (!auth?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!auth.isAdmin) {
      return NextResponse.json(
        { error: 'فقط ادمین می‌تواند sync دستی اجرا کند' },
        { status: 403 },
      );
    }

    const result = await syncSitesForAdmin();

    await systemLog({
      userId: auth.id,
      action: 'MANUAL_SITE_SYNC',
      entity: 'Site',
      details: result as unknown as Record<string, unknown>,
    });

    return NextResponse.json({
      success: true,
      result,
      message: `همگام‌سازی انجام شد: ${result.added} سایت جدید اضافه شد`,
    });
  } catch (error) {
    console.error('Manual sync error:', error);
    return NextResponse.json(
      { error: 'خطا در همگام‌سازی سایت‌ها' },
      { status: 500 },
    );
  }
}
