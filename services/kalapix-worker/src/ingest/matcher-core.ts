import type { Image, Product } from '@prisma/kalapix-client';
import { normalizePersianText } from '@atlas/persian-text';
import { extractBarcodeFromFilename, normalizeFilename } from './filename-barcode';

type TextSignature = { norm: string; words: Set<string>; bigrams: Set<string> };

function textSignature(raw: string): TextSignature {
  const norm = normalizePersianText(raw).toLowerCase().trim();
  const words = new Set(norm.split(/\s+/).filter(Boolean));
  const bigrams = new Set<string>();
  for (let i = 0; i < norm.length - 1; i++) bigrams.add(norm.slice(i, i + 2));
  return { norm, words, bigrams };
}

/**
 * معادل ریاضی similarityScore(a, b) از filename-barcode.ts، اما روی
 * امضاهای از پیش محاسبه‌شده — چون در روش ۳ (شباهت نام) هر محصول باید با
 * ~۵۰هزار نام فایل مقایسه شود، محاسبه‌ی norm/words/bigrams از صفر برای هر
 * جفت (که similarityScore انجام می‌دهد) روی کل کاتالوگ عملاً غیرقابل‌اجرا
 * بود (golden test روی داده‌ی واقعی بیش از ۲۰ دقیقه بدون نتیجه اجرا شد).
 * این تابع فقط cache می‌کند — هیچ فرمول یا رفتاری تغییر نکرده، خروجی برای
 * هر جفت ورودی یکسان با similarityScore(a, b) است.
 */
function scoreFromSignatures(a: TextSignature, b: TextSignature): number {
  if (!a.norm || !b.norm) return 0;
  if (a.norm === b.norm) return 1;

  let jaccard = 0;
  if (a.words.size > 0 && b.words.size > 0) {
    let intersection = 0;
    for (const w of a.words) if (b.words.has(w)) intersection++;
    const union = new Set([...a.words, ...b.words]).size;
    jaccard = intersection / union;
  }

  let containment = 0;
  if (a.norm.includes(b.norm) || b.norm.includes(a.norm)) {
    containment = Math.min(a.norm.length, b.norm.length) / Math.max(a.norm.length, b.norm.length);
  }

  let bigramSim = 0;
  if (a.bigrams.size > 0 && b.bigrams.size > 0) {
    let intersection = 0;
    for (const bg of a.bigrams) if (b.bigrams.has(bg)) intersection++;
    const union = new Set([...a.bigrams, ...b.bigrams]).size;
    bigramSim = intersection / union;
  }

  return Math.max(jaccard, containment, bigramSim);
}

/**
 * کران بالای ریاضی روی scoreFromSignatures — بدون هیچ عملیات روی محتوای
 * Setها، فقط از اندازه‌ها (که O(1) در دسترس‌اند). چون jaccard/bigramSim
 * هرگز از min(size)/max(size) بیشتر نمی‌شوند (intersection ≤ min، union ≥
 * max) و containment یا دقیقاً min(len)/max(len) است یا صفر، این کران هرگز
 * کمتر از امتیاز واقعی نیست — یعنی حذف جفت‌هایی که این کران رویشان به
 * fuzzyThreshold نمی‌رسد، تضمینی امن است (هیچ match واقعی از دست نمی‌رود)،
 * فقط محاسبه‌ی گران intersection/union را برای جفت‌های آشکارا نامرتبط رد
 * می‌کند — روی کاتالوگ ۲۰هزار محصول × ۵۰هزار نام‌فایل تفاوت چندده‌برابری در
 * زمان اجرا داشت.
 */
function upperBoundScore(a: TextSignature, b: TextSignature): number {
  const wordBound =
    a.words.size > 0 && b.words.size > 0 ? Math.min(a.words.size, b.words.size) / Math.max(a.words.size, b.words.size) : 0;
  const containmentBound =
    a.norm.length > 0 && b.norm.length > 0
      ? Math.min(a.norm.length, b.norm.length) / Math.max(a.norm.length, b.norm.length)
      : 0;
  const bigramBound =
    a.bigrams.size > 0 && b.bigrams.size > 0
      ? Math.min(a.bigrams.size, b.bigrams.size) / Math.max(a.bigrams.size, b.bigrams.size)
      : 0;
  return Math.max(wordBound, containmentBound, bigramBound);
}

const MATCH_CONFIG = {
  fuzzyThreshold: 0.55,
  barcodeMatchWeight: 1.0,
  refMatchWeight: 0.9,
  nameMatchWeight: 0.7,
} as const;

export type ComputedMatch = {
  productId: number;
  imageId: number;
  method: string;
  confidence: number;
  slot: number;
};

export type MatcherStats = {
  barcode: number;
  excelRef: number;
  similarity: number;
  total: number;
};

/**
 * پورت دقیق match_images() از matcher.py — سه روش تطبیق به همان ترتیب و
 * همان قوانین توقف: بارکد، ارجاع اکسل (raw_data.image_refs)، و فقط اگر
 * هیچ‌کدام از این دو چیزی نداد، شباهت نام (حداکثر ۳ تصویر با بالاترین امتیاز).
 * عمداً بدون هیچ import از prisma/DB نگه داشته شده — هم توسط matcher.ts
 * (اجرای واقعی صف kalapix:ingest) و هم مستقیماً توسط اسکریپت golden test
 * (services/kalapix-api/scripts/golden-test-matcher.ts) استفاده می‌شود؛ اگر
 * این فایل side-effect دیتابیسی داشت، import کردنش از سرویس دیگر ایمن نبود.
 */
export function computeMatches(
  products: Pick<Product, 'id' | 'barcode' | 'nameNormalized' | 'rawData'>[],
  images: Pick<Image, 'id' | 'filename'>[],
): { matches: ComputedMatch[]; stats: MatcherStats } {
  const nameIndex = new Map<string, { id: number; filename: string }[]>();
  const barcodeIndex = new Map<string, { id: number; filename: string }[]>();

  for (const img of images) {
    const stem = img.filename.includes('.') ? img.filename.slice(0, img.filename.lastIndexOf('.')) : img.filename;
    const key = stem.trim();
    if (!nameIndex.has(key)) nameIndex.set(key, []);
    nameIndex.get(key)!.push(img);

    const bc = extractBarcodeFromFilename(img.filename);
    if (bc) {
      if (!barcodeIndex.has(bc)) barcodeIndex.set(bc, []);
      barcodeIndex.get(bc)!.push(img);
    }
  }

  // امضای هر نام فایل یک‌بار محاسبه می‌شود (نه یک‌بار به‌ازای هر محصول) —
  // چون در روش ۳ برای هر محصولی که به این مرحله برسد، همه‌ی نام‌فایل‌ها
  // پیمایش می‌شوند و مقدار این محاسبه مستقل از محصول است.
  const fnameSignatures = new Map<string, TextSignature>();
  for (const fname of nameIndex.keys()) {
    fnameSignatures.set(fname, textSignature(normalizeFilename(fname)));
  }

  const matches: ComputedMatch[] = [];
  const stats: MatcherStats = { barcode: 0, excelRef: 0, similarity: 0, total: 0 };

  for (const prod of products) {
    let slot = 1;

    // ── روش ۱: تطبیق بارکد ──────────────────────────────
    for (const img of barcodeIndex.get(prod.barcode) ?? []) {
      matches.push({
        productId: prod.id,
        imageId: img.id,
        method: 'barcode',
        confidence: MATCH_CONFIG.barcodeMatchWeight,
        slot,
      });
      slot++;
      stats.barcode++;
    }

    // ── روش ۲: ارجاع اکسل ───────────────────────────────
    const rawData = prod.rawData as { image_refs?: unknown[] } | null;
    const refs = Array.isArray(rawData?.image_refs) ? rawData!.image_refs : [];
    for (const ref of refs) {
      let refStem = String(ref).trim();
      if (refStem.includes('.')) refStem = refStem.slice(0, refStem.lastIndexOf('.'));
      for (const img of nameIndex.get(refStem) ?? []) {
        matches.push({
          productId: prod.id,
          imageId: img.id,
          method: 'excel_ref',
          confidence: MATCH_CONFIG.refMatchWeight,
          slot,
        });
        slot++;
        stats.excelRef++;
      }
    }

    // ── روش ۳: شباهت نام (فقط اگر هنوز تطبیقی نشده) ──────
    if (slot === 1 && prod.nameNormalized) {
      const prodSig = textSignature(prod.nameNormalized);
      let bestScore = 0;
      let bestImages: { id: number; filename: string }[] = [];

      for (const [fname, imgs] of nameIndex) {
        const fnameSig = fnameSignatures.get(fname)!;
        if (upperBoundScore(prodSig, fnameSig) <= MATCH_CONFIG.fuzzyThreshold) continue;
        const score = scoreFromSignatures(prodSig, fnameSig);
        if (score > MATCH_CONFIG.fuzzyThreshold && score > bestScore) {
          bestScore = score;
          bestImages = imgs;
        }
      }

      if (bestImages.length > 0) {
        for (const img of bestImages.slice(0, 3)) {
          matches.push({
            productId: prod.id,
            imageId: img.id,
            method: `similarity:${bestScore.toFixed(2)}`,
            confidence: bestScore * MATCH_CONFIG.nameMatchWeight,
            slot,
          });
          slot++;
          stats.similarity++;
        }
      }
    }
  }

  stats.total = stats.barcode + stats.excelRef + stats.similarity;
  return { matches, stats };
}
