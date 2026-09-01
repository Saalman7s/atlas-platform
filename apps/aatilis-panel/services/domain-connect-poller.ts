/**
 * Background poller for in-flight custom-domain → ArvanCloud CDN
 * connections. Sibling to monitoring-service.ts (same pattern: a self-
 * rescheduling setTimeout loop, started once from app/api/init/route.ts).
 *
 * Each tick advances every non-terminal Domain row by one state-machine step
 * (see lib/domain-connect.ts) — e.g. detects that a customer's DNS now
 * verifies against ArvanCloud and moves CDN_REGISTERED → CDN_ACTIVE, then on
 * a later tick auto-configures origin/DDoS/cache/SSL and binds the aaPanel
 * vhost, without the customer needing to keep the panel tab open.
 */

import prisma from '@/lib/prisma';
import { pollDomainConnection } from '@/lib/domain-connect';
import { isArvanCloudConfigured } from '@/lib/arvancloud';

const POLL_INTERVAL_MS = 2 * 60 * 1000; // هر ۲ دقیقه

let timer: ReturnType<typeof setTimeout> | null = null;
let isRunning = false;

export function startDomainConnectPoller(): void {
  if (timer) return;
  if (!isArvanCloudConfigured()) {
    console.log('[domain-connect-poller] ARVANCLOUD_API_TOKEN not set, poller disabled');
    return;
  }
  console.log('[domain-connect-poller] started');
  scheduleNext(0);
}

export function stopDomainConnectPoller(): void {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

function scheduleNext(delayMs: number): void {
  timer = setTimeout(async () => {
    timer = null;
    await tick();
    scheduleNext(POLL_INTERVAL_MS);
  }, delayMs);
  if (timer.unref) timer.unref();
}

async function tick(): Promise<void> {
  if (isRunning) return;
  isRunning = true;
  try {
    const pending = await prisma.domain.findMany({
      where: { cdnStatus: { notIn: ['LIVE', 'FAILED', 'NOT_CONNECTED'] } },
    });
    for (const domain of pending) {
      try {
        await pollDomainConnection(domain);
      } catch (err) {
        console.error(`[domain-connect-poller] failed for ${domain.domain}:`, err);
      }
    }
  } catch (err) {
    console.error('[domain-connect-poller] tick failed:', err);
  } finally {
    isRunning = false;
  }
}
