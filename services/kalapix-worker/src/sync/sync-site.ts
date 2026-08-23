import type { Queue } from 'bullmq';
import { prisma } from '../prisma';

const NEEDS_SYNC_STATUSES = new Set(['pending', 'outdated', 'failed', 'timeout']);

/**
 * Port of sync_engine.py's `sync_all()`, adapted to BullMQ: instead of
 * looping through every store_product in one long-running job, this fans
 * out one 'sync-product' job per product that needs sync, so BullMQ's own
 * retry/backoff/concurrency apply per product rather than to the whole
 * site run.
 */
export async function fanOutSiteSync(
  syncQueue: Queue,
  siteId: number,
  slot = 1,
): Promise<{ total: number; enqueued: number; skipped: number }> {
  const storeProducts = await prisma.storeProduct.findMany({
    where: { siteId },
    select: { id: true },
  });
  const statuses = await prisma.syncStatus.findMany({
    where: { siteId, slot },
    select: { storeProductId: true, status: true },
  });
  const statusByProduct = new Map(statuses.map((s) => [s.storeProductId, s.status]));

  let enqueued = 0;
  let skipped = 0;
  for (const sp of storeProducts) {
    const status = statusByProduct.get(sp.id);
    if (status && !NEEDS_SYNC_STATUSES.has(status)) {
      skipped++;
      continue;
    }
    await syncQueue.add(
      'sync-product',
      { siteId, storeProductId: sp.id, slot },
      // Deterministic jobId — re-triggering a site sync while a product's
      // job is still queued/active is a harmless no-op, not a duplicate.
      { jobId: `sync-product-${siteId}-${sp.id}-${slot}` },
    );
    enqueued++;
  }

  return { total: storeProducts.length, enqueued, skipped };
}
