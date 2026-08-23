import { prisma } from '../prisma';
import { computeMatches, type MatcherStats } from './matcher-core';

export type { ComputedMatch, MatcherStats } from './matcher-core';
export { computeMatches } from './matcher-core';

/**
 * اجرای واقعی تطبیق روی کل دیتابیس — بارگذاری products/images غیرتکراری،
 * محاسبه با computeMatches، و درج idempotent (تطبیق‌های تکراری product+image
 * را با @@unique([productId, imageId]) نادیده می‌گیرد، مطابق `MatchRepo.insert`
 * پایتون که از INSERT OR IGNORE استفاده می‌کرد). محصولات بدون تصویر و
 * تصاویر بدون محصول به‌عنوان Issue ثبت می‌شوند (پورت گزارش‌های پایانی matcher.py).
 */
export async function runMatcher(): Promise<MatcherStats> {
  // نکته: پایتون فقط images را با is_duplicate=0 فیلتر می‌کرد، نه products —
  // برای وفاداری به golden test (۵۶٬۸۴۱ match تولیدشده‌ی پایتون)، اینجا هم
  // عمداً همان رفتار حفظ شده، نه فیلتر کردن محصولات تکراری.
  const [products, images] = await Promise.all([
    prisma.product.findMany(),
    prisma.image.findMany({ where: { isDuplicate: false } }),
  ]);

  const { matches, stats } = computeMatches(products, images);

  for (const m of matches) {
    await prisma.match.upsert({
      where: { productId_imageId: { productId: m.productId, imageId: m.imageId } },
      create: m,
      update: {},
    });
  }

  const matchedProductIds = new Set(matches.map((m) => m.productId));
  const matchedImageIds = new Set(matches.map((m) => m.imageId));

  for (const prod of products) {
    if (!matchedProductIds.has(prod.id)) {
      await prisma.issue.create({
        data: {
          severity: 'WARNING',
          category: 'NO_IMAGE',
          message: `محصول بدون تصویر: ${prod.barcode} - ${prod.name}`,
          barcode: prod.barcode,
        },
      });
    }
  }
  for (const img of images) {
    if (!matchedImageIds.has(img.id)) {
      await prisma.issue.create({
        data: {
          severity: 'INFO',
          category: 'UNUSED_IMAGE',
          message: `تصویر بدون محصول: ${img.filename}`,
          details: JSON.stringify({ imageId: img.id }),
        },
      });
    }
  }

  return stats;
}
