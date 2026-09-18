import type { Queue } from 'bullmq';
import { prisma } from '../prisma';
import { selectStoreProductsToSync } from './sync-site-core';

/**
 * Port of sync_engine.py's `sync_all()`, adapted to BullMQ: instead of
 * looping through every store_product in one long-running job, this fans
 * out one 'sync-product' job per product that needs sync, so BullMQ's own
 * retry/backoff/concurrency apply per product rather than to the whole
 * site run.
 *
 * `requestedIds`, when given, bypasses the full-site query and status
 * filter entirely — only those exact store_products are queued (the
 * SitesService caller has already verified they belong to this site).
 * See docs/kalapix/ACCEPTANCE_TESTS.md's "⛔ مسدودکنندهٔ فنی" section.
 */
export async function fanOutSiteSync(
  syncQueue: Queue,
  siteId: number,
  slot = 1,
  requestedIds?: number[],
): Promise<{ total: number; enqueued: number; skipped: number }> {
  let storeProductIds: number[] = [];
  let statusByProduct = new Map<number, string>();

  if (!requestedIds || requestedIds.length === 0) {
    const storeProducts = await prisma.storeProduct.findMany({
      where: { siteId },
      select: { id: true },
    });
    storeProductIds = storeProducts.map((sp) => sp.id);

    const statuses = await prisma.syncStatus.findMany({
      where: { siteId, slot },
      select: { storeProductId: true, status: true },
    });
    statusByProduct = new Map(statuses.map((s) => [s.storeProductId, s.status]));
  }

  const { toEnqueue, skipped } = selectStoreProductsToSync(storeProductIds, statusByProduct, requestedIds);

  for (const id of toEnqueue) {
    await syncQueue.add(
      'sync-product',
      { siteId, storeProductId: id, slot },
      // Deterministic jobId — re-triggering a site sync while a product's
      // job is still queued/active is a harmless no-op, not a duplicate.
      { jobId: `sync-product-${siteId}-${id}-${slot}` },
    );
  }

  const total = requestedIds && requestedIds.length > 0 ? requestedIds.length : storeProductIds.length;
  return { total, enqueued: toEnqueue.length, skipped };
}
