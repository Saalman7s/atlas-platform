/**
 * این route در startup فراخوانی می‌شود تا background sync را شروع کند.
 * در next.config.ts می‌توانید آن را به صورت خودکار فراخوانی کنید.
 */
import { NextResponse } from 'next/server';
import { startBackgroundSync } from '@/services/monitoring-service';
import { startDomainConnectPoller } from '@/services/domain-connect-poller';

export const runtime = 'nodejs';

// یک بار در module load اجرا می‌شود
startBackgroundSync();
startDomainConnectPoller();

export async function GET() {
  return NextResponse.json({ status: 'ok' });
}
