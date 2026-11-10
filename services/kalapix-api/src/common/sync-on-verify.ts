/**
 * KPX-M11 — after an operator/admin verifies an image, queue an immediate
 * `sync-product` job for every store product of that barcode whose site is
 * allow-listed in `KALAPIX_SYNC_ON_VERIFY_SITE_IDS` (comma-separated site
 * ids). Empty/unset env ⇒ no jobs (sync_statuses still flips to
 * pending/outdated via enqueueSyncForBarcode; an ADMIN `sync-site` sends it).
 * ⚠️ Each queued job is a real WooCommerce write that REPLACES the product
 * gallery with the verified image.
 */
export function parseSyncOnVerifySiteIds(raw: string | undefined): Set<number> {
  const ids = new Set<number>();
  for (const part of (raw ?? '').split(',')) {
    const n = Number(part.trim());
    if (part.trim() !== '' && Number.isInteger(n) && n > 0) ids.add(n);
  }
  return ids;
}

export interface SyncOnVerifyJob {
  name: 'sync-product';
  data: { siteId: number; storeProductId: number; slot: 1 };
  opts: { jobId: string };
}

export function buildSyncOnVerifyJobs(
  storeProducts: { id: number; siteId: number }[],
  allowedSiteIds: Set<number>,
  imageId: number,
): SyncOnVerifyJob[] {
  return storeProducts
    .filter((sp) => allowedSiteIds.has(sp.siteId))
    .map((sp) => ({
      name: 'sync-product',
      data: { siteId: sp.siteId, storeProductId: sp.id, slot: 1 },
      opts: { jobId: `verify-${sp.siteId}-${sp.id}-${imageId}` },
    }));
}
