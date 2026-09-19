/**
 * تبدیل یک کاندیدای تصویر به **تصویر تأییدشده** — نقطهٔ مشترک همهٔ مسیرهای
 * auto-approve.
 *
 * چرا این فایل هست: پوشش تصویر با نوشتن کاندیدا بالا نمی‌رود، با **تأیید**
 * کاندیدا بالا می‌رود. تا امروز تنها مسیری که این کار را می‌کرد
 * `autoApproveFromIranianSites` بود و منطق ذخیره/تأیید/sync داخل خودش
 * قفل بود. اینجا همان منطق به‌صورت قابل‌استفادهٔ مجدد بیرون کشیده شد تا
 * مسیر «کاندیدای موجود از دامنهٔ trusted» مجبور نباشد نسخهٔ سومش را بنویسد
 * (نسخهٔ دوم `upsertSyncStatusForBarcode` از قبل در kalapix-api هست).
 *
 * `fetchers/iranian-auto-approve.ts` هم به همین توابع سوییچ شد — نسخهٔ دوم
 * `upsertSyncStatusForBarcode` که آنجا بود حذف شد. نسخهٔ باقی‌مانده در
 * `kalapix-api/src/common/enqueue-sync.ts` است که سرویس دیگری است.
 */
import { createHash } from 'node:crypto';
import { getImageDimensionsFromBuffer } from '@atlas/images';
import { prisma } from '../prisma';
import { s3, KALAPIX_IMAGES_BUCKET } from '../s3';
import { nextTrustTier, type TrustTier } from '@atlas/scraper';

/** همان دروازه‌های ابعادی `autoApproveFromIranianSites`. */
export const MIN_DIM = 400;
export const MAX_DIM = 3000;

export type ApproveOutcome =
  | { approved: true; imageId: number }
  | { approved: false; reason: string };

function extensionFor(url: string): 'webp' | 'png' | 'jpg' {
  const low = url.toLowerCase();
  return low.includes('.webp') ? 'webp' : low.includes('.png') ? 'png' : 'jpg';
}

/** دروازهٔ ابعاد — تنها چیزی که بین دانلود و ذخیره قضاوت می‌کند. */
export async function passesDimensionGate(buffer: Buffer): Promise<{ ok: boolean; width: number; height: number }> {
  const { width, height } = await getImageDimensionsFromBuffer(buffer).catch(() => ({ width: 0, height: 0 }));
  return { ok: width >= MIN_DIM && height >= MIN_DIM && width <= MAX_DIM && height <= MAX_DIM, width, height };
}

/**
 * تصویر را با `verified=true` ذخیره و در MinIO آپلود می‌کند، بقیهٔ تصویرهای
 * تأییدنشدهٔ همان بارکد را هم تأیید می‌کند، کاندیداهای pending آن بارکد را
 * `approved` می‌زند و `sync_status` را به‌روز می‌کند.
 *
 * عیناً همان ترتیبی که `autoApproveFromIranianSites` انجام می‌داد — تا
 * رفتار دو مسیر یکی بماند.
 */
export async function saveApprovedImage(barcode: string, url: string, buffer: Buffer, source: string): Promise<number> {
  const extension = extensionFor(url);
  const sha256Hash = createHash('sha256').update(buffer).digest('hex');

  const image = await prisma.image.create({
    data: {
      filename: '',
      filepath: `${source}:${barcode}:${Date.now()}`,
      storageKey: '',
      barcode,
      fileSize: buffer.length,
      sha256Hash,
      extension,
      source,
      verified: true,
    },
  });

  const storageKey = `${barcode}/${image.id}.${extension}`;
  await s3.upload({
    bucket: KALAPIX_IMAGES_BUCKET,
    fileName: storageKey,
    file: buffer,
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
  return image.id;
}

const STALE_STATUSES = new Set(['uploaded', 'has_image']);

/**
 * `sync_status` (اسلات ۱/۲) را برای هر store_product این بارکد به دو تصویر
 * تأییدشدهٔ اخیر می‌بندد. دوقلوی محلی
 * `services/kalapix-api/src/common/enqueue-sync.ts` — دو سرویس جدا بدون
 * پکیج domain-logic مشترک، همان الگویی که `sync-product.ts` هم دارد.
 */
export async function upsertSyncStatusForBarcode(barcode: string): Promise<void> {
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
        await prisma.syncStatus.update({ where: { id: existingStatus.id }, data: { status: nextStatus, imageId, errorMessage: '' } });
      }
    }
  }
}

// ---------------------------------------------------------------------------
// حلقهٔ بازخورد رده‌ی اعتماد
// ---------------------------------------------------------------------------

/**
 * هر تأیید/رد را روی دامنهٔ منبع ثبت می‌کند و رده را دوباره حساب می‌کند.
 *
 * **بدون این تابع، `nextTrustTier` هرگز ورودی نمی‌گرفت**: `approved`/
 * `rejected` هیچ‌جای مخزن نوشته نمی‌شد، پس هیچ دامنه‌ای از `probation` بیرون
 * نمی‌آمد، پس هیچ‌چیز auto-approve نمی‌شد و هر کاندیدا برای همیشه منتظر
 * انسان می‌ماند. این حلقهٔ بسته‌نشده همان چیزی بود که نرخ تبدیل را صفر نگه
 * داشته بود.
 *
 * `blocked` همیشه پایانی است و این تابع هرگز از آن خارج نمی‌کند.
 */
export async function recordDomainReview(domain: string, outcome: 'approved' | 'rejected'): Promise<TrustTier | null> {
  const row = await prisma.sourceDomain.findUnique({ where: { domain } });
  if (!row) return null;

  const approved = row.approved + (outcome === 'approved' ? 1 : 0);
  const rejected = row.rejected + (outcome === 'rejected' ? 1 : 0);
  const tier = nextTrustTier(row.trustTier as TrustTier, { approved, rejected });

  await prisma.sourceDomain.update({
    where: { domain },
    data: { approved, rejected, ...(tier !== row.trustTier ? { trustTier: tier } : {}) },
  });
  return tier;
}
