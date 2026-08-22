import { Prisma } from '@prisma/kalapix-client';

const STALE_STATUSES = new Set(['uploaded', 'has_image']);

/**
 * Port of Python's `SnappMatchRepo.confirm` (database.py) — marks the match
 * confirmed, transfers snapp product metadata onto Product (only filling
 * fields that were empty), verifies any already-downloaded snapp image for
 * the barcode, and upserts sync_status slot 1.
 *
 * Returns the barcode + the id of an already-verified snapp image for it
 * (if any existed before this call) so callers can decide whether a fresh
 * download is still needed.
 */
export async function confirmSnappMatchCore(
  tx: Prisma.TransactionClient,
  matchId: number,
): Promise<{ ok: boolean; barcode?: string; siteId?: number; storeProductId?: number; verifiedImageId?: number | null }> {
  const match = await tx.snappMatch.findUnique({
    where: { id: matchId },
    include: { snappProduct: true, storeProduct: true },
  });
  if (!match) return { ok: false };

  const { snappProduct, storeProduct } = match;
  const barcode = storeProduct.barcode;

  await tx.snappMatch.update({
    where: { id: matchId },
    data: { status: 'confirmed', confirmedAt: new Date() },
  });

  const product = await tx.product.findFirst({ where: { barcode } });
  if (product) {
    await tx.product.update({
      where: { id: product.id },
      data: {
        snappId: snappProduct.snappId,
        snappCategory: snappProduct.categoryTitle,
        snappSubcategory: snappProduct.subcategoryTitle,
        snappEntity: snappProduct.productEntity,
        description: product.description === '' ? snappProduct.description : undefined,
        rawBrand: product.rawBrand === '' ? snappProduct.brandTitle : undefined,
        rawCategory: product.rawCategory === '' ? snappProduct.categoryTitle : undefined,
        subcategory: product.subcategory === '' ? snappProduct.subcategoryTitle : undefined,
        snappConfirmed: true,
      },
    });
  }

  await tx.image.updateMany({
    where: { barcode, source: 'snapp', isDuplicate: false },
    data: { verified: true },
  });

  const verifiedImage = await tx.image.findFirst({
    where: { barcode, source: 'snapp', verified: true, isDuplicate: false },
    orderBy: { id: 'desc' },
  });

  const existingStatus = await tx.syncStatus.findUnique({
    where: {
      siteId_storeProductId_slot: { siteId: storeProduct.siteId, storeProductId: storeProduct.id, slot: 1 },
    },
  });

  if (!existingStatus) {
    await tx.syncStatus.create({
      data: {
        siteId: storeProduct.siteId,
        storeProductId: storeProduct.id,
        slot: 1,
        imageId: verifiedImage?.id,
      },
    });
  } else {
    const nextStatus = STALE_STATUSES.has(existingStatus.status) ? 'outdated' : 'pending';
    await tx.syncStatus.update({
      where: { id: existingStatus.id },
      data: {
        status: nextStatus,
        imageId: verifiedImage?.id ?? existingStatus.imageId,
        errorMessage: '',
      },
    });
  }

  return {
    ok: true,
    barcode,
    siteId: storeProduct.siteId,
    storeProductId: storeProduct.id,
    verifiedImageId: verifiedImage?.id ?? null,
  };
}
