import type { StoreProduct } from '@prisma/kalapix-client';
import { prisma } from '../prisma';

export type ResolvedImage = {
  imageId: number;
  storageKey: string;
  filename: string;
  imageVersion: number;
};

const SOURCE_PRIORITY: Record<string, number> = { local: 0, snapp: 1, google: 2 };
function sourceRank(source: string): number {
  return SOURCE_PRIORITY[source] ?? 3;
}

function isUsableStorageKey(storageKey: string | null | undefined): storageKey is string {
  return !!storageKey && storageKey !== 'MISSING';
}

function toResolved(image: {
  id: number;
  storageKey: string;
  filename: string;
  imageVersion: number;
}): ResolvedImage {
  return {
    imageId: image.id,
    storageKey: image.storageKey,
    filename: image.filename || `${image.id}.jpg`,
    imageVersion: image.imageVersion,
  };
}

/**
 * Port of sync_engine.py's `_get_image_for_product()`. Priority order:
 *   1. the image already pinned on this site/product/slot's sync_status
 *      row (set by the phase-4 approval flow's enqueueSyncForBarcode)
 *   2. customImage (legacy per-store override, matched to an Image row)
 *   3. verified Match rows for the barcode (local > snapp > google > other,
 *      then slot asc, then newest image id first — mirrors
 *      MatchRepo.get_verified_for_barcode's ORDER BY)
 *   4. a verified Image with this barcode and no Match row at all
 */
export async function resolveImageForProduct(
  storeProduct: StoreProduct,
  siteId: number,
  slot: number,
): Promise<ResolvedImage | null> {
  const pinned = await prisma.syncStatus.findUnique({
    where: { siteId_storeProductId_slot: { siteId, storeProductId: storeProduct.id, slot } },
    include: { image: true },
  });
  if (pinned?.image && isUsableStorageKey(pinned.image.storageKey)) {
    return toResolved(pinned.image);
  }

  if (storeProduct.customImage) {
    const custom = await prisma.image.findFirst({
      where: { filepath: storeProduct.customImage },
    });
    if (custom && isUsableStorageKey(custom.storageKey)) {
      return toResolved(custom);
    }
  }

  const products = await prisma.product.findMany({
    where: { barcode: storeProduct.barcode },
    select: { id: true },
  });
  if (products.length > 0) {
    const matches = await prisma.match.findMany({
      where: {
        productId: { in: products.map((p) => p.id) },
        image: { verified: true, isDuplicate: false },
      },
      include: { image: true },
    });
    matches.sort((a, b) => {
      const rankDiff = sourceRank(a.image.source) - sourceRank(b.image.source);
      if (rankDiff !== 0) return rankDiff;
      if (a.slot !== b.slot) return a.slot - b.slot;
      return b.image.id - a.image.id;
    });
    const usable = matches.find((m) => isUsableStorageKey(m.image.storageKey));
    if (usable) return toResolved(usable.image);
  }

  const direct = await prisma.image.findMany({
    where: { barcode: storeProduct.barcode, verified: true, isDuplicate: false },
    orderBy: { id: 'asc' },
  });
  const directUsable = direct.find((img) => isUsableStorageKey(img.storageKey));
  if (directUsable) return toResolved(directUsable);

  return null;
}
