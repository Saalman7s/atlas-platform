import { Prisma } from '@prisma/kalapix-client';

const STALE_STATUSES = new Set(['uploaded', 'has_image']);

/**
 * Pure decision for what an existing sync_status row should flip to once a
 * new verified image lands for its barcode. Anything not in STALE_STATUSES —
 * including 'no_image' (services/kalapix-worker/src/sync/sync-product.ts:
 * "confirmed no verified image yet") and ordinary 'failed'/'timeout' —
 * reactivates as 'pending' rather than 'outdated', since 'outdated' implies
 * a previously-synced image is now stale, which isn't true for a row that
 * was never successfully synced in the first place.
 */
export function nextSyncStatusForNewImage(currentStatus: string): string {
  return STALE_STATUSES.has(currentStatus) ? 'outdated' : 'pending';
}

/**
 * Port of Python's `_enqueue_sync_for_barcode` (dashboard/api.py) — after a
 * barcode's image(s) get approved, upsert a sync_status row per
 * (site, storeProduct, slot 1|2) so the sync worker picks the new image up.
 * Only touches rows for verified, non-duplicate images.
 */
export async function enqueueSyncForBarcode(
  tx: Prisma.TransactionClient,
  barcode: string,
  imageIds?: number[],
): Promise<void> {
  let ids: number[];
  if (!imageIds || imageIds.length === 0) {
    const rows = await tx.image.findMany({
      where: { barcode, verified: true, isDuplicate: false },
      orderBy: { updatedAt: 'desc' },
      take: 2,
      select: { id: true },
    });
    ids = rows.map((r) => r.id);
  } else {
    const rows = await tx.image.findMany({
      where: { id: { in: imageIds }, verified: true },
      select: { id: true },
    });
    ids = rows.map((r) => r.id);
  }

  if (ids.length === 0) return;

  const storeProducts = await tx.storeProduct.findMany({
    where: { barcode },
    select: { id: true, siteId: true },
  });

  for (const sp of storeProducts) {
    for (let i = 0; i < Math.min(ids.length, 2); i++) {
      const slot = i + 1;
      const imageId = ids[i];
      const existing = await tx.syncStatus.findUnique({
        where: { siteId_storeProductId_slot: { siteId: sp.siteId, storeProductId: sp.id, slot } },
      });

      if (!existing) {
        await tx.syncStatus.create({
          data: { siteId: sp.siteId, storeProductId: sp.id, slot, status: 'pending', imageId },
        });
      } else {
        const nextStatus = nextSyncStatusForNewImage(existing.status);
        await tx.syncStatus.update({
          where: { id: existing.id },
          data: { status: nextStatus, imageId, errorMessage: '' },
        });
      }
    }
  }
}
