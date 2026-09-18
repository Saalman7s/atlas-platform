/**
 * Pure product-selection logic for fanOutSiteSync — no I/O, no Prisma, no
 * BullMQ. See sync-site.ts for the impure orchestration that calls this.
 */

export const NEEDS_SYNC_STATUSES = new Set(['pending', 'outdated', 'failed', 'timeout']);

export type SelectionResult = { toEnqueue: number[]; skipped: number };

/**
 * When `requestedIds` is given (non-empty), it's used verbatim — the
 * caller (SitesService.enqueueSiteSync) already validated that every id
 * belongs to this site, so no status filter applies here.
 *
 * Otherwise, every store_product id is included unless it already has a
 * sync_status whose status is not one of NEEDS_SYNC_STATUSES (e.g.
 * 'uploaded', 'has_image', 'not_in_wc', 'no_image' — the last meaning "we
 * confirmed there's no verified image for this barcode yet", set by
 * sync-product.ts; re-queuing it every fan-out would just re-hit
 * WooCommerce to rediscover the same absence) — the original full-site
 * fan-out.
 */
export function selectStoreProductsToSync(
  storeProductIds: number[],
  statusByProduct: Map<number, string>,
  requestedIds?: number[],
): SelectionResult {
  if (requestedIds && requestedIds.length > 0) {
    return { toEnqueue: requestedIds, skipped: 0 };
  }

  const toEnqueue: number[] = [];
  let skipped = 0;
  for (const id of storeProductIds) {
    const status = statusByProduct.get(id);
    if (status && !NEEDS_SYNC_STATUSES.has(status)) {
      skipped++;
      continue;
    }
    toEnqueue.push(id);
  }
  return { toEnqueue, skipped };
}
