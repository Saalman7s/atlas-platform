import { createHash } from 'node:crypto';
import { getImageDimensionsFromBuffer } from '@atlas/images';
import { prisma } from '../prisma';
import { s3, KALAPIX_IMAGES_BUCKET } from '../s3';
import { searchIranianSites, downloadIranianImage } from './iranian';
import { isDuplicateAcrossBarcodes, type SeenUrls } from './iranian-core';

const MIN_DIM = 400;
const MAX_DIM = 3000;

// Shared across the whole process lifetime (a bulk run makes thousands of
// sequential per-barcode calls) so a banner/placeholder image that resurfaces
// for an unrelated barcode later in the same run still gets caught.
const seenUrls: SeenUrls = new Map();

export type AutoApproveResult = { approved: boolean; imageId: number | null; reason: string };

/**
 * Port of `image_dispatcher.py`'s `auto_approve_from_wecobox` — despite the
 * historical name it tries every trusted direct Iranian source
 * (`searchIranianSites`: wecobox, pardismarkets, rojashop, sababeh,
 * martestan, sabad, rosheh — not only wecobox), and the first candidate
 * with acceptable dimensions is saved with `verified=true` straight away —
 * no manual QA, unlike the Google-source candidate flow. On success, every
 * other unverified/non-duplicate image for the barcode is verified too and
 * pending `ImageCandidate`s are marked approved. Shared by both the
 * image-fetch endpoint's "stage 1" and the standalone
 * wecobox-bulk-approval endpoint (see main.ts's `fetch`/`snapp` job
 * handlers).
 */
export async function autoApproveFromIranianSites(barcode: string, productName = ''): Promise<AutoApproveResult> {
  const existing = await prisma.image.findFirst({
    where: { barcode, verified: true, isDuplicate: false },
    select: { id: true },
  });
  if (existing) return { approved: false, imageId: null, reason: 'already_verified' };

  const candidates = await searchIranianSites(barcode, productName, 10);
  if (!candidates.length) return { approved: false, imageId: null, reason: 'not_found_in_direct_sources' };

  let pickedUrl: string | null = null;
  let pickedBuffer: Buffer | null = null;
  let lastReason = 'not_found_in_direct_sources';

  for (const candidate of candidates) {
    if (candidate.ambiguous) {
      lastReason = 'ambiguous_search_result';
      continue;
    }
    if (isDuplicateAcrossBarcodes(seenUrls, candidate.url, barcode)) {
      lastReason = 'duplicate_across_barcodes';
      continue;
    }
    const buffer = await downloadIranianImage(candidate.url);
    if (!buffer) {
      lastReason = 'download_failed';
      continue;
    }
    const { width, height } = await getImageDimensionsFromBuffer(buffer).catch(() => ({ width: 0, height: 0 }));
    if (width < MIN_DIM || height < MIN_DIM || width > MAX_DIM || height > MAX_DIM) {
      lastReason = `bad_dimensions_${width}x${height}`;
      continue;
    }
    pickedUrl = candidate.url;
    pickedBuffer = buffer;
    break;
  }

  if (!pickedUrl || !pickedBuffer) return { approved: false, imageId: null, reason: lastReason };

  const lowUrl = pickedUrl.toLowerCase();
  const extension = lowUrl.includes('.webp') ? 'webp' : lowUrl.includes('.png') ? 'png' : 'jpg';
  const sha256Hash = createHash('sha256').update(pickedBuffer).digest('hex');

  const image = await prisma.image.create({
    data: {
      filename: '',
      filepath: `wecobox:${barcode}:${Date.now()}`,
      storageKey: '',
      barcode,
      fileSize: pickedBuffer.length,
      sha256Hash,
      extension,
      source: 'wecobox',
      verified: true,
    },
  });
  const storageKey = `${barcode}/${image.id}.${extension}`;
  await s3.upload({
    bucket: KALAPIX_IMAGES_BUCKET,
    fileName: storageKey,
    file: pickedBuffer,
    contentType: `image/${extension === 'jpg' ? 'jpeg' : extension}`,
  });
  await prisma.image.update({ where: { id: image.id }, data: { storageKey, filename: storageKey.split('/').pop() } });

  await prisma.image.updateMany({
    where: { barcode, verified: false, isDuplicate: false, id: { not: image.id } },
    data: { verified: true },
  });
  await prisma.imageCandidate.updateMany({
    where: { barcode, status: 'pending' },
    data: { status: 'approved', approvedAt: new Date() },
  });

  await upsertSyncStatusForBarcode(barcode);

  return { approved: true, imageId: image.id, reason: 'ok' };
}

const STALE_STATUSES = new Set(['uploaded', 'has_image']);

/**
 * Local twin of `services/kalapix-api/src/common/enqueue-sync.ts`'s
 * `enqueueSyncForBarcode` — upserts `sync_status` (slot 1/2) for every
 * store_product matching this barcode, pointing at the up-to-2
 * most-recently-verified images. Duplicated rather than shared because
 * kalapix-api and kalapix-worker are separate deployable services with no
 * shared domain-logic package today — `sync-product.ts`/`pre-check-site.ts`
 * in this same directory already follow the same local-upsert pattern.
 */
async function upsertSyncStatusForBarcode(barcode: string): Promise<void> {
  const images = await prisma.image.findMany({
    where: { barcode, verified: true, isDuplicate: false },
    orderBy: { updatedAt: 'desc' },
    take: 2,
    select: { id: true },
  });
  if (!images.length) return;

  const storeProducts = await prisma.storeProduct.findMany({ where: { barcode }, select: { id: true, siteId: true } });
  for (const sp of storeProducts) {
    for (let i = 0; i < images.length; i++) {
      const slot = i + 1;
      const imageId = images[i]!.id;
      const existingStatus = await prisma.syncStatus.findUnique({
        where: { siteId_storeProductId_slot: { siteId: sp.siteId, storeProductId: sp.id, slot } },
      });
      if (!existingStatus) {
        await prisma.syncStatus.create({ data: { siteId: sp.siteId, storeProductId: sp.id, slot, status: 'pending', imageId } });
      } else {
        const nextStatus = STALE_STATUSES.has(existingStatus.status) ? 'outdated' : 'pending';
        await prisma.syncStatus.update({
          where: { id: existingStatus.id },
          data: { status: nextStatus, imageId, errorMessage: '' },
        });
      }
    }
  }
}
