import { WooCommerceClient, WordPressClient } from '@atlas/woocommerce';
import { prisma } from '../prisma';
import { downloadImageBuffer } from '../s3';
import { classifySyncError } from './error-classify';
import { resolveImageForProduct } from './resolve-image';
import { decryptSiteCredentials } from './site-credentials';
import { NEEDS_SYNC_STATUSES } from './sync-site-core';

type StatusUpdate = {
  imageId?: number;
  wpMediaId?: number;
  syncedVersion?: number;
  errorMessage?: string;
};

async function updateStatus(
  siteId: number,
  storeProductId: number,
  slot: number,
  status: string,
  data: StatusUpdate = {},
): Promise<void> {
  const payload = {
    status,
    ...data,
    ...(status === 'uploaded' ? { lastSynced: new Date() } : {}),
  };
  await prisma.syncStatus.upsert({
    where: { siteId_storeProductId_slot: { siteId, storeProductId, slot } },
    create: { siteId, storeProductId, slot, ...payload },
    update: payload,
  });
}

/**
 * Port of sync_engine.py's `sync_product()` for one (site, storeProduct,
 * slot). Returns true when the product is already in sync or was
 * successfully synced; false for permanent, non-retryable failures ("no
 * verified image", "SKU not in WooCommerce"). Transient failures (upload /
 * WC-update errors) are recorded on the sync_status row and then re-thrown
 * so BullMQ's configured attempts/backoff (see @atlas/jobs createQueue)
 * retries the job — this function does not hand-roll its own retry loop.
 */
export async function syncStoreProduct(
  siteId: number,
  storeProductId: number,
  slot = 1,
): Promise<boolean> {
  const [site, storeProduct] = await Promise.all([
    prisma.site.findUnique({ where: { id: siteId } }),
    prisma.storeProduct.findUnique({ where: { id: storeProductId } }),
  ]);
  if (!site || !storeProduct) return false;

  const image = await resolveImageForProduct(storeProduct, siteId, slot);
  if (!image) {
    // Not a sync failure — there is simply nothing to upload yet. Kept out
    // of NEEDS_SYNC_STATUSES (sync-site-core.ts) so repeat site syncs don't
    // re-queue and re-hit WooCommerce for the same barcode every time; once
    // a verified image shows up, upsertSyncStatusForBarcode
    // (fetchers/iranian-auto-approve.ts) / enqueueSyncForBarcode
    // (kalapix-api's common/enqueue-sync.ts) flip it back to pending/outdated.
    await updateStatus(siteId, storeProductId, slot, 'no_image', {
      errorMessage: 'تصویر verified پیدا نشد',
    });
    return false;
  }

  const statusRec = await prisma.syncStatus.upsert({
    where: { siteId_storeProductId_slot: { siteId, storeProductId, slot } },
    create: { siteId, storeProductId, slot, status: 'pending', imageId: image.imageId },
    update: {},
  });

  let currentStatus = statusRec.status;
  if (currentStatus === 'uploaded') {
    if (image.imageVersion <= statusRec.syncedVersion) return true; // up to date
    currentStatus = 'outdated';
  }

  if (!NEEDS_SYNC_STATUSES.has(currentStatus)) return true; // has_image / not_in_wc → skip

  const creds = decryptSiteCredentials(site);
  const wc = new WooCommerceClient(creds);
  const wp = new WordPressClient(creds);

  let wpProductId = storeProduct.wpProductId || 0;
  if (!wpProductId) {
    wpProductId = (await wc.getProductIdBySku(storeProduct.sku).catch(() => null)) ?? 0;
    if (wpProductId) {
      await prisma.storeProduct.update({ where: { id: storeProductId }, data: { wpProductId } });
    }
  }
  if (!wpProductId) {
    await updateStatus(siteId, storeProductId, slot, 'failed', {
      imageId: image.imageId,
      errorMessage: `محصول با SKU=${storeProduct.sku} در ووکامرس پیدا نشد`,
    });
    return false;
  }

  let wpMediaId: number;
  try {
    const buffer = await downloadImageBuffer(image.storageKey);
    const media = await wp.uploadMedia(buffer, image.filename);
    wpMediaId = media.id;
  } catch (err) {
    await updateStatus(siteId, storeProductId, slot, classifySyncError(err), {
      imageId: image.imageId,
      errorMessage: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }

  try {
    await wc.updateProductImages(wpProductId, [wpMediaId]);
  } catch (err) {
    await updateStatus(siteId, storeProductId, slot, classifySyncError(err), {
      imageId: image.imageId,
      wpMediaId,
      errorMessage: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }

  await updateStatus(siteId, storeProductId, slot, 'uploaded', {
    imageId: image.imageId,
    wpMediaId,
    syncedVersion: image.imageVersion,
    errorMessage: '',
  });
  return true;
}
