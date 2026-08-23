/**
 * Pure helpers ported from image_dispatcher.py — no I/O, no Playwright, no
 * Prisma. Kept separate from dispatcher.ts (the impure orchestration) so
 * selector/regex drift can be caught by fast unit tests instead of only
 * showing up as empty production results.
 */

export const MIN_SIZE = 400;
export const PREFERRED_SIZE = 600;
export const MAX_ASPECT_RATIO = 1.5;
export const MIN_BARCODE_DIGITS = 8;
export const IRANIAN_BARCODE_PREFIX = '626';

const IRANIAN_DOMAINS = [
  '.ir', 'digikala', 'snapp', 'rojashop', '2okan', 'wecobox',
  'arkayshop', 'mosbatesabz', 'torob', 'basalam', 'okala',
  'emalls', 'jadmarket', 'karafs', 'kala',
];
const FOREIGN_BLOCKED = ['amazon', 'walmart', 'ebay', 'etsy', 'alibaba'];

export function isIranianBarcode(barcode: string): boolean {
  return String(barcode).trim().startsWith(IRANIAN_BARCODE_PREFIX);
}

export function isValidBarcode(barcode: string): boolean {
  const digits = String(barcode).trim().replace(/\D/g, '');
  return digits.length >= MIN_BARCODE_DIGITS;
}

/** Extracts Google encrypted-tbn thumbnail URLs from search-result HTML. */
export function extractThumbnailUrls(html: string): string[] {
  const thumbs: string[] = [];
  const tbnPattern = /"(https:\/\/encrypted-tbn\d+\.gstatic\.com\/images\?[^"]+)"/g;
  for (const m of html.matchAll(tbnPattern)) {
    const url = m[1].replace(/\\u003d/g, '=').replace(/\\u0026/g, '&');
    if (!thumbs.includes(url)) thumbs.push(url);
  }
  const tbn2Pattern = /(https:\/\/encrypted-tbn\d+\.gstatic\.com\/images\?q=[^\\",\s]+)/g;
  for (const m of html.matchAll(tbn2Pattern)) {
    if (!thumbs.includes(m[1])) thumbs.push(m[1]);
  }
  return thumbs;
}

const FAKE_IMAGE_PATTERNS = [
  'darhalakasi', 'dar-hal-akasi', 'dar_hal_akasi',
  'no-image', 'noimage', 'placeholder', 'coming-soon',
];

export function isFakeImage(url: string): boolean {
  const low = url.toLowerCase();
  return FAKE_IMAGE_PATTERNS.some((p) => low.includes(p));
}

/** Extracts real product-image URLs (not thumbnails/logos) from Google search-result HTML. */
export function extractImageUrls(html: string): string[] {
  const urls: string[] = [];
  const imgresPattern = /\/imgres\?[^"]*imgurl=([^&"]+)/g;
  for (const m of html.matchAll(imgresPattern)) {
    const url = decodeURIComponent(m[1]);
    if (url && !url.startsWith('data:')) urls.push(url);
  }
  const jsonPattern = /\["(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)(?:\?[^"]*)?)",[0-9]+,[0-9]+\]/g;
  for (const m of html.matchAll(jsonPattern)) {
    const url = m[1].replace(/\\u003d/g, '=').replace(/\\u0026/g, '&');
    if (!url.includes('encrypted-tbn') && !urls.includes(url)) urls.push(url);
  }
  return urls.filter(
    (u) =>
      !isFakeImage(u) &&
      !u.includes('encrypted-tbn') &&
      !u.includes('gstatic.com') &&
      !u.includes('google.com') &&
      !u.includes('googleapis.com') &&
      !u.includes('youtube.com'),
  );
}

/** Puts Iranian-domain URLs first, blocked-foreign domains last, drops fake-image URLs entirely. */
export function sortUrlsByPriority(urls: string[]): string[] {
  const priority = (u: string): number => {
    const low = u.toLowerCase();
    if (low.includes('darhalakasi') || low.includes('dar-hal-akasi')) return 999;
    if (IRANIAN_DOMAINS.some((d) => low.includes(d))) return 0;
    if (FOREIGN_BLOCKED.some((d) => low.includes(d))) return 2;
    return 1;
  };
  return urls
    .map((u) => ({ u, p: priority(u) }))
    .sort((a, b) => a.p - b.p)
    .filter((x) => x.p < 999)
    .map((x) => x.u);
}

export function isGood(w: number, h: number): boolean {
  if (w < MIN_SIZE || h < MIN_SIZE) return false;
  return Math.max(w, h) / Math.max(Math.min(w, h), 1) <= MAX_ASPECT_RATIO;
}

export function isPreferred(w: number, h: number): boolean {
  if (w < PREFERRED_SIZE || h < PREFERRED_SIZE) return false;
  return Math.max(w, h) / Math.max(Math.min(w, h), 1) <= 1.3;
}

/** Detects an image's source site from its URL, for `ImageCandidate.sourceType`. */
export function detectSource(url: string): string {
  const low = url.toLowerCase();
  if (low.includes('torob.com')) return 'torob';
  if (low.includes('bertina.ir')) return 'bertina';
  if (low.includes('havand.ir')) return 'havand';
  if (low.includes('hyperneshat.com')) return 'hyperneshat';
  if (low.includes('wecobox.com')) return 'wecobox';
  if (low.includes('pardismarkets.ir')) return 'pardismarkets';
  if (low.includes('chichimarket.com')) return 'chichimarket';
  if (low.includes('digikala.com') || low.includes('dkstatics-public.digikala.com')) return 'digikala';
  return 'google';
}

/** Picks the file extension a downloaded image should be saved with. */
export function extensionForUrl(url: string): string {
  const low = url.toLowerCase();
  if (low.includes('.png')) return '.png';
  if (low.includes('.webp')) return '.webp';
  return '.jpg';
}
