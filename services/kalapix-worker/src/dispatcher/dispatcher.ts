import { createHash } from 'node:crypto';
import { sleep } from '@atlas/scraper';
import { prisma } from '../prisma';
import { s3, KALAPIX_IMAGES_BUCKET } from '../s3';
import { searchGoogleImagesPlaywright } from '../fetchers/google-images';
import { searchIranianSites } from '../fetchers/iranian';
import { searchBertinaWeb } from '../fetchers/bertina';
import { searchDigikalaViaBertina } from '../fetchers/digikala';
import {
  isIranianBarcode,
  isValidBarcode,
  isFakeImage,
  detectSource,
  extensionForUrl,
} from './dispatcher-core';

const DOWNLOAD_TIMEOUT_MS = 4000;
const HEADERS: Record<string, string> = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0',
};

export type ImageCandidateDraft = {
  rank: number;
  sourceType: string;
  url: string;
  width: number;
  height: number;
  selectable: boolean;
};

async function download(url: string): Promise<Buffer | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
    try {
      const resp = await fetch(url, { headers: HEADERS, signal: controller.signal });
      clearTimeout(timer);
      if (resp.status !== 200) return null;
      const ct = resp.headers.get('content-type') ?? '';
      if (!ct.includes('image') && !['.jpg', '.jpeg', '.png', '.webp'].some((e) => url.toLowerCase().endsWith(e))) return null;
      return Buffer.from(await resp.arrayBuffer());
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

type NextDataProduct = { image_url?: string };

function extractTorobImageUrls(html: string): string[] {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return [];
  try {
    const data = JSON.parse(m[1]) as { props?: { pageProps?: { products?: NextDataProduct[] } } };
    const products = data.props?.pageProps?.products ?? [];
    return products
      .slice(0, 10)
      .map((p) => p.image_url ?? '')
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function torobQuery(query: string): Promise<string[]> {
  try {
    const url = new URL('https://torob.com/search/');
    url.searchParams.set('query', query);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const resp = await fetch(url.toString(), {
      headers: { ...HEADERS, Referer: 'https://torob.com/' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (resp.status !== 200) return [];
    return extractTorobImageUrls(await resp.text());
  } catch {
    return [];
  }
}

/** Port of `_search_torob` — a Google-rate-limit fallback via torob.com's own search. */
async function searchTorob(query: string, barcode = ''): Promise<string[]> {
  const urls: string[] = [];
  for (const q of [barcode, query]) {
    if (!q) continue;
    const found = await torobQuery(q);
    for (const u of found) if (!urls.includes(u)) urls.push(u);
    if (urls.length) return urls;
  }

  if (!urls.length && query) {
    const words = query
      .replace(barcode, '')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 1 && !/^\d+$/.test(w));
    for (const n of [4, 3, 2]) {
      const shortQ = words.slice(0, n).join(' ');
      if (!shortQ) continue;
      const found = await torobQuery(shortQ);
      if (found.length) {
        for (const u of found) if (!urls.includes(u)) urls.push(u);
        break;
      }
    }
  }
  return urls;
}

/** Port of `_search_torob_via_bertina` — relays through Bertina to find torob's product page for a more precise image. */
async function searchTorobViaBertina(query: string): Promise<string[]> {
  try {
    const bertinaResults = await searchBertinaWeb(query, 10);
    const torobProductUrl = bertinaResults.find(
      (u) => u.toLowerCase().includes('torob.com/p/') && !u.toLowerCase().includes('/search/') && !u.toLowerCase().includes('/browse/'),
    );
    if (!torobProductUrl) return [];

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const resp = await fetch(torobProductUrl, { headers: { ...HEADERS, Referer: 'https://torob.com/' }, signal: controller.signal });
    clearTimeout(timer);
    if (resp.status !== 200) return [];
    const html = await resp.text();
    const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) return [];
    const data = JSON.parse(m[1]);

    const images: string[] = [];
    const findImages = (obj: unknown): void => {
      if (obj && typeof obj === 'object') {
        if (Array.isArray(obj)) {
          for (const item of obj) findImages(item);
        } else {
          const rec = obj as Record<string, unknown>;
          if (typeof rec['image_url'] === 'string' && rec['image_url']) {
            const url = rec['image_url'] as string;
            const low = url.toLowerCase();
            if (url.startsWith('http') && !low.includes('.svg') && !low.includes('sad_torob') && !low.includes('logo') && !low.includes('icon')) {
              images.push(url);
            }
          }
          for (const v of Object.values(rec)) findImages(v);
        }
      }
    };
    findImages(data);
    return [...new Set(images)].slice(0, 3);
  } catch {
    return [];
  }
}

/** Port of `_build_candidates` — parallel download + top10/algo-5 selection. */
async function buildCandidates(urls: string[], maxScan = 20): Promise<ImageCandidateDraft[]> {
  const filtered = urls.filter((u) => !isFakeImage(u));
  if (!filtered.length) return [];

  const scanUrls = filtered.slice(0, Math.max(maxScan * 3, 30));
  const settled = await Promise.allSettled(
    scanUrls.map(async (url) => {
      const buffer = await download(url);
      if (!buffer) return null;
      // Dimension checking (Python uses Pillow) is intentionally not
      // ported here — @atlas/images' getImageDimensions requires a file
      // path/stream, not a candidate we want to fully process before we
      // even know if it'll be picked. Width/height default to 0 and get
      // filled in later by the optimize pipeline once an image is approved.
      return { url, buffer };
    }),
  );

  const downloaded = settled
    .map((s) => (s.status === 'fulfilled' ? s.value : null))
    .filter((x): x is { url: string; buffer: Buffer } => x !== null);

  const candidates: ImageCandidateDraft[] = [];
  downloaded.slice(0, 10).forEach((item, i) => {
    candidates.push({ rank: i + 1, sourceType: detectSource(item.url), url: item.url, width: 0, height: 0, selectable: true });
  });

  return candidates;
}

/** Port of `_fetch_by_name` — used for invalid (<8 digit) barcodes. */
async function fetchByName(nameQuery: string, maxResults = 10): Promise<ImageCandidateDraft[]> {
  if (!nameQuery) return [];
  const googleUrls = await searchGoogleImagesPlaywright(nameQuery, maxResults);
  const torobUrls = await searchTorob(nameQuery);
  const urls = [...torobUrls, ...googleUrls.filter((u) => !torobUrls.includes(u))];
  if (!urls.length) return [];
  return buildCandidates(urls, maxResults);
}

/**
 * Port of `search_multi`'s main branching logic (barcode-split recursion is
 * handled by the caller — `fetchCandidatesForBarcode` below calls this once
 * per already-split sub-barcode).
 */
async function searchMulti(barcode: string, query: string): Promise<ImageCandidateDraft[]> {
  const isIranian = isIranianBarcode(barcode);
  const hasValidBarcode = isValidBarcode(barcode);
  const productName = query.includes(barcode) ? query.replace(barcode, '').trim() : query.trim();

  if (isIranian) {
    const digikalaUrls = await searchDigikalaViaBertina(productName || barcode, 5).catch(() => []);

    const barcodeGoogleUrls = await searchGoogleImagesPlaywright(barcode, 10);
    let nameGoogleUrls: string[] = [];
    if (productName) {
      await sleep(1000);
      nameGoogleUrls = await searchGoogleImagesPlaywright(productName, 10);
    }
    let urls = [...new Set([...barcodeGoogleUrls, ...nameGoogleUrls])];

    const torobUrls = await searchTorob(productName, barcode);
    const torobBertinaUrls = await searchTorobViaBertina(productName || barcode);
    for (const u of torobBertinaUrls) if (!urls.includes(u)) urls.unshift(u);
    for (const u of torobUrls) if (!urls.includes(u)) urls.push(u);

    const iranianResults = await searchIranianSites(barcode, productName, 10);
    for (const r of iranianResults) if (!urls.includes(r.url)) urls.unshift(r.url);

    for (const u of [...digikalaUrls].reverse()) if (!urls.includes(u)) urls.unshift(u);

    if (!urls.length) return [];
    return buildCandidates(urls, 20);
  }

  if (!hasValidBarcode) {
    return fetchByName(productName || barcode, 10);
  }

  // Foreign, valid barcode (>=8 digits, not 626-prefixed): name-search
  // candidates from Iranian-priority Google results. Python additionally
  // fetches 3 non-selectable "sample thumbnail" preview images
  // (encrypted-tbn) here for operator context — intentionally not ported;
  // it's a cosmetic preview, not a selectable candidate, and the extraction
  // pattern relies on raw Google HTML that the Playwright-driven search no
  // longer fetches as a text blob. Documented gap, see ROADMAP.
  return fetchByName(productName || barcode, 5);
}

/** Splits a store's occasionally-concatenated multi-barcode field (data-entry error, not something we "fix"). */
function splitConcatenatedBarcode(barcode: string): string[] {
  const digits = barcode.trim();
  if (digits.length >= 24 && digits.length % 13 === 0) {
    const parts: string[] = [];
    for (let i = 0; i < digits.length; i += 13) parts.push(digits.slice(i, i + 13));
    if (parts.every((p) => /^\d{13}$/.test(p))) return parts;
  }
  return [barcode];
}

/**
 * Main entry point queued by `kalapix:fetch`'s `fetch-barcode` job — port of
 * `GoogleImageFetcher.fetch_for_barcode`: searches by barcode and by name,
 * merges/re-ranks, and writes the result as pending `ImageCandidate` rows
 * (the phase-4 approval UI/endpoints take it from there).
 */
export async function fetchCandidatesForBarcode(barcode: string, productName = ''): Promise<{ ok: boolean; count: number }> {
  const subBarcodes = splitConcatenatedBarcode(barcode);
  let candidates: ImageCandidateDraft[] = [];

  if (subBarcodes.length > 1) {
    for (const sub of subBarcodes) {
      const subCandidates = await searchMulti(sub, sub).catch(() => []);
      candidates.push(...subCandidates);
    }
  } else {
    const byBarcode = await searchMulti(barcode, barcode).catch(() => []);
    candidates.push(...byBarcode);

    if (productName && productName.length > 3) {
      const byName = await searchMulti(barcode, productName).catch(() => []);
      const existingUrls = new Set(candidates.map((c) => c.url));
      for (const c of byName) {
        if (!existingUrls.has(c.url)) {
          candidates.push(c);
          existingUrls.add(c.url);
        }
      }
    }
  }

  if (!candidates.length) return { ok: false, count: 0 };

  candidates.forEach((c, i) => (c.rank = i + 1));

  await prisma.imageCandidate.deleteMany({ where: { barcode, status: 'pending' } });
  await prisma.imageCandidate.createMany({
    data: candidates.map((c) => ({
      barcode,
      rank: c.rank,
      sourceType: c.sourceType,
      url: c.url,
      width: c.width,
      height: c.height,
      selectable: c.selectable,
      status: 'pending',
    })),
  });

  return { ok: true, count: candidates.length };
}

/**
 * Single-best-image direct-save flow — port of `search_and_download` +
 * `_save_to_db`. Kept available but NOT wired to the `kalapix:fetch` queue
 * by default; `fetchCandidatesForBarcode` (multi-candidate,
 * operator-approved) is the one wired in main.ts because it integrates with
 * the candidate-approval UI/endpoints phase 4 already built. This function
 * exists for completeness/parity with the Python source.
 */
export async function searchAndDownloadBest(barcode: string): Promise<{ status: string; imageId: number | null }> {
  const urls = await searchGoogleImagesPlaywright(barcode, 8);
  if (!urls.length) return { status: 'no_results', imageId: null };

  for (const url of urls) {
    const buffer = await download(url);
    if (!buffer) continue;

    const sha256Hash = createHash('sha256').update(buffer).digest('hex');
    const image = await prisma.image.create({
      data: {
        filename: '',
        filepath: `google:${barcode}:${Date.now()}`,
        storageKey: '',
        barcode,
        fileSize: buffer.length,
        sha256Hash,
        extension: extensionForUrl(url),
        source: 'google',
        verified: false,
      },
    });
    const storageKey = `${barcode}/${image.id}${extensionForUrl(url)}`;
    await s3.upload({ bucket: KALAPIX_IMAGES_BUCKET, fileName: storageKey, file: buffer, contentType: 'image/jpeg' });
    await prisma.image.update({ where: { id: image.id }, data: { storageKey, filename: storageKey.split('/').pop() } });

    const product = await prisma.product.findFirst({ where: { barcode } });
    if (product) {
      await prisma.match
        .create({ data: { productId: product.id, imageId: image.id, method: 'google', confidence: 0.5, slot: 1 } })
        .catch(() => undefined);
    }

    return { status: 'downloaded', imageId: image.id };
  }

  return { status: 'no_suitable_image', imageId: null };
}
