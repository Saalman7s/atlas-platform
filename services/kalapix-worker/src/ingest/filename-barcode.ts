import { normalizePersianText } from '@atlas/persian-text';

/**
 * حذف پسوند فایل — پورت `Path_stem` از normalizer.py
 */
function stem(filename: string): string {
  return filename.includes('.') ? filename.slice(0, filename.lastIndexOf('.')) : filename;
}

/**
 * استخراج بارکد از نام فایل — پورت `extract_barcode_from_filename`. سه الگو به
 * ترتیب: عدد خالص ۸-۱۴ رقمی، شروع با عدد، یا عدد در هر جای نام.
 */
export function extractBarcodeFromFilename(filename: string): string {
  const s = stem(filename).trim();
  const exact = /^(\d{8,14})$/.exec(s);
  if (exact) return exact[1]!;
  const prefix = /^(\d{8,14})/.exec(s);
  if (prefix) return prefix[1]!;
  const anywhere = /(\d{8,14})/.exec(s);
  if (anywhere) return anywhere[1]!;
  return '';
}

/**
 * نرمال‌سازی نام فایل برای مقایسه — پورت `normalize_filename`: نرمال‌سازی
 * فارسی + حذف پسوند + حذف کاراکترهای جداکننده‌ی خاص.
 */
export function normalizeFilename(name: string): string {
  let normalized = normalizePersianText(name);
  normalized = normalized.replace(/\.[a-zA-Z]+$/, '');
  normalized = normalized.replace(/[_\-.()[\]]+/g, ' ');
  return normalized.trim();
}

/**
 * شباهت دو رشته — ترکیب Jaccard (کلمه‌ای) + Containment + Bigram overlap،
 * پورت دقیق `similarity_score` از normalizer.py. عمداً از fuzzySimilarity
 * موجود در @atlas/persian-text استفاده نمی‌کند چون آن فرمول فقط Dice-bigram
 * است و برای golden test (تطبیق دقیق با ۵۶٬۸۴۱ match تولیدشده‌ی پایتون)
 * فرمول باید بیت‌به‌بیت با پایتون یکسان بماند.
 */
export function similarityScore(a: string, b: string): number {
  const na = normalizePersianText(a).toLowerCase().trim();
  const nb = normalizePersianText(b).toLowerCase().trim();
  if (!na || !nb) return 0;
  if (na === nb) return 1;

  const wa = new Set(na.split(/\s+/).filter(Boolean));
  const wb = new Set(nb.split(/\s+/).filter(Boolean));
  let jaccard = 0;
  if (wa.size > 0 && wb.size > 0) {
    let intersection = 0;
    for (const w of wa) if (wb.has(w)) intersection++;
    const union = new Set([...wa, ...wb]).size;
    jaccard = intersection / union;
  }

  let containment = 0;
  if (na.includes(nb) || nb.includes(na)) {
    containment = Math.min(na.length, nb.length) / Math.max(na.length, nb.length);
  }

  const bigramsOf = (s: string): Set<string> => {
    const set = new Set<string>();
    for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
    return set;
  };
  const ba = bigramsOf(na);
  const bb = bigramsOf(nb);
  let bigramSim = 0;
  if (ba.size > 0 && bb.size > 0) {
    let intersection = 0;
    for (const bg of ba) if (bb.has(bg)) intersection++;
    const union = new Set([...ba, ...bb]).size;
    bigramSim = intersection / union;
  }

  return Math.max(jaccard, containment, bigramSim);
}
