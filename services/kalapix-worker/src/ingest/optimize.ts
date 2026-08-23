import { generateThumbnail, hashBufferSha256, optimizeImage, perceptualHash, toWebp } from '@atlas/images';
import { KALAPIX_IMAGES_BUCKET, downloadImageBuffer, s3 } from '../s3';
import { prisma } from '../prisma';

export type OptimizeImageResult = {
  ok: boolean;
  skipped?: 'missing-storage-key' | 'already-optimized';
  resized?: boolean;
  optimizedPath?: string;
  webpPath?: string;
  thumbPath?: string;
};

/**
 * پورت optimize_images() از optimizer.py برای یک تصویر — پورت‌شده به مدل
 * per-image job (نه حلقه‌ی طولانی روی همه‌ی رکوردها) چون فایل اصلی حالا در
 * MinIO است نه دیسک محلی: دانلود بافر اصلی، محاسبه sha256/perceptualHash
 * (اگر هنوز محاسبه نشده)، سپس تولید نسخه‌ی بهینه (ریسایز+JPEG)، WebP و
 * thumbnail و آپلود هر سه به MinIO. مسیرهای تولیدشده روی ستون‌های از پیش
 * آماده‌ی optimizedPath/webpPath/thumbPath (schema.prisma) نوشته می‌شوند.
 * Idempotent: اگر optimizedPath از قبل پر باشد، کاری انجام نمی‌شود.
 */
export async function optimizeImageById(imageId: number): Promise<OptimizeImageResult> {
  const image = await prisma.image.findUnique({ where: { id: imageId } });
  if (!image) return { ok: false };
  if (!image.storageKey || image.storageKey === 'MISSING') return { ok: false, skipped: 'missing-storage-key' };
  if (image.optimizedPath) return { ok: true, skipped: 'already-optimized' };

  const original = await downloadImageBuffer(image.storageKey);

  const [optimized, webp, thumb, pHash] = await Promise.all([
    optimizeImage(original),
    toWebp(original),
    generateThumbnail(original),
    image.perceptualHash ? Promise.resolve(image.perceptualHash) : perceptualHash(original),
  ]);

  const optimizedKey = `optimized/${image.barcode || 'unknown'}/${image.id}.jpg`;
  const webpKey = `webp/${image.barcode || 'unknown'}/${image.id}.webp`;
  const thumbKey = `thumbnails/${image.barcode || 'unknown'}/${image.id}.jpg`;

  await Promise.all([
    s3.upload({ bucket: KALAPIX_IMAGES_BUCKET, fileName: optimizedKey, file: optimized.buffer, contentType: 'image/jpeg' }),
    s3.upload({ bucket: KALAPIX_IMAGES_BUCKET, fileName: webpKey, file: webp, contentType: 'image/webp' }),
    s3.upload({ bucket: KALAPIX_IMAGES_BUCKET, fileName: thumbKey, file: thumb, contentType: 'image/jpeg' }),
  ]);

  await prisma.image.update({
    where: { id: image.id },
    data: {
      optimizedPath: optimizedKey,
      webpPath: webpKey,
      thumbPath: thumbKey,
      perceptualHash: pHash,
      sha256Hash: image.sha256Hash || hashBufferSha256(original),
    },
  });

  return { ok: true, resized: optimized.resized, optimizedPath: optimizedKey, webpPath: webpKey, thumbPath: thumbKey };
}
