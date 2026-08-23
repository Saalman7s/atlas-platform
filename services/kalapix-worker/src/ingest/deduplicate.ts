import { hammingDistance } from '@atlas/images';
import { prisma } from '../prisma';

const NEAR_DUPLICATE_HAMMING_THRESHOLD = 5; // برای dHash ۶۴بیتی — پورت‌شده در فاز ۶، پایتون معادل نداشت

export type DedupeStats = {
  duplicateImages: number;
  duplicateBarcodes: number;
  nearDuplicateImages: number;
};

/**
 * پورت detect_duplicates() از deduplicator.py:
 *   ۱. تصاویر تکراری دقیق بر اساس sha256Hash (معادل md5_hash پایتون) — قدیمی‌ترین
 *      id به‌عنوان original نگه داشته می‌شود، بقیه isDuplicate=true/duplicateOf می‌شوند.
 *   ۲. بارکدهای تکراری بین محصولات → Issue (WARNING) — فقط گزارش، تغییری در داده نمی‌دهد.
 * بخش «نام‌های مشابه» پایتون (فقط بر مبنای filename، بدون محتوای واقعی تصویر)
 * در پورت با تشخیص near-duplicate واقعی بر اساس perceptualHash جایگزین شده —
 * قابلیتی که پایتون هرگز نداشت؛ این‌ها فقط INFO ثبت می‌شوند، به‌صورت خودکار
 * isDuplicate نمی‌شوند (چون شباهت بصری تقریبی است، نه اثبات‌شده مثل sha256).
 */
export async function detectDuplicates(): Promise<DedupeStats> {
  const stats: DedupeStats = { duplicateImages: 0, duplicateBarcodes: 0, nearDuplicateImages: 0 };

  // ── ۱. تصاویر تکراری دقیق (sha256) ──────────────────────
  const images = await prisma.image.findMany({
    where: { isDuplicate: false, sha256Hash: { not: '' } },
    select: { id: true, sha256Hash: true, perceptualHash: true },
    orderBy: { id: 'asc' },
  });

  const groupsByHash = new Map<string, number[]>();
  for (const img of images) {
    if (!groupsByHash.has(img.sha256Hash)) groupsByHash.set(img.sha256Hash, []);
    groupsByHash.get(img.sha256Hash)!.push(img.id);
  }

  for (const [hash, ids] of groupsByHash) {
    if (ids.length <= 1) continue;
    const [originalId, ...dupIds] = ids;
    for (const dupId of dupIds) {
      await prisma.image.update({ where: { id: dupId }, data: { isDuplicate: true, duplicateOf: originalId } });
      stats.duplicateImages++;
    }
    await prisma.issue.create({
      data: {
        severity: 'INFO',
        category: 'DUPLICATE_IMAGE',
        message: `تصویر تکراری (hash): ${ids.length} نسخه`,
        details: JSON.stringify({ imageIds: ids, hash }),
      },
    });
  }

  // ── ۲. بارکدهای تکراری بین محصولات ──────────────────────
  const dupBarcodes = await prisma.product.groupBy({
    by: ['barcode'],
    _count: { barcode: true },
    having: { barcode: { _count: { gt: 1 } } },
  });
  for (const dup of dupBarcodes) {
    stats.duplicateBarcodes++;
    await prisma.issue.create({
      data: {
        severity: 'WARNING',
        category: 'DUPLICATE_BARCODE',
        message: `بارکد تکراری: ${dup.barcode} (${dup._count.barcode} بار)`,
        barcode: dup.barcode,
        details: JSON.stringify({ count: dup._count.barcode }),
      },
    });
  }

  // ── ۳. near-duplicate بر اساس perceptualHash (فاز ۶، جدید) ──────────────
  // مقایسه‌ی زوجی سراسری روی ده‌ها هزار تصویر O(n²) عملی نیست؛ چون شباهت
  // بصری فقط بین تصاویر همان بارکد معنا دارد (نه بین دو محصول کاملاً متفاوت)،
  // مقایسه به داخل هر گروه بارکد محدود می‌شود — هر گروه معمولاً کمتر از ۱۰ عکس دارد.
  const withHash = await prisma.image.findMany({
    where: { isDuplicate: false, perceptualHash: { not: '' }, barcode: { not: '' } },
    select: { id: true, barcode: true, perceptualHash: true },
  });
  const byBarcode = new Map<string, typeof withHash>();
  for (const img of withHash) {
    if (!byBarcode.has(img.barcode)) byBarcode.set(img.barcode, []);
    byBarcode.get(img.barcode)!.push(img);
  }

  for (const group of byBarcode.values()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i]!;
        const b = group[j]!;
        if (hammingDistance(a.perceptualHash, b.perceptualHash) <= NEAR_DUPLICATE_HAMMING_THRESHOLD) {
          stats.nearDuplicateImages++;
          await prisma.issue.create({
            data: {
              severity: 'INFO',
              category: 'NEAR_DUPLICATE_IMAGE',
              message: `تصویر مشابه بصری (perceptual hash): image ${a.id} و ${b.id}`,
              barcode: a.barcode,
              details: JSON.stringify({ imageIds: [a.id, b.id] }),
            },
          });
        }
      }
    }
  }

  return stats;
}
