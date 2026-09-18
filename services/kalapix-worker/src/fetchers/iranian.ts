import { withRetry, RateLimiter } from '@atlas/scraper';
import { prisma } from '../prisma';
import { extractWcImages, extractPhpImages, isValidImg, hasNoResultsMarker, type ImageResult } from './iranian-core';

const UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';
const HEADERS: Record<string, string> = {
  'User-Agent': UA,
  Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
  'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.5',
};
const SEARCH_TIMEOUT_MS = 12_000;
const DOWNLOAD_TIMEOUT_MS = 8_000;

// Shared across the whole process lifetime (a bulk run makes thousands of
// sequential per-barcode calls) so each source domain sees at most one
// request every `minDelayMs`, regardless of how many barcodes are processed.
const limiter = new RateLimiter(1500);

type SiteType = 'woocommerce' | 'php_custom';

type IranianSite = {
  name: string;
  domain: string;
  type: SiteType;
  searchUrl: string;
  searchParams: Record<string, string>;
  searchParamName: string;
  barcodeOnly: boolean;
  imageDir?: string;
};

// Port of Python's IRANIAN_SITES config. Left as a code constant (not
// DB-driven) — unlike the taxonomy category-map, these are structural
// per-site scrape parameters, not editable business config.
const IRANIAN_SITES: IranianSite[] = [
  { name: 'wecobox', domain: 'wecobox.com', type: 'woocommerce', searchUrl: 'https://wecobox.com/', searchParams: { post_type: 'product' }, searchParamName: 's', barcodeOnly: true },
  { name: 'pardismarkets', domain: 'pardismarkets.ir', type: 'woocommerce', searchUrl: 'https://pardismarkets.ir/', searchParams: { post_type: 'product' }, searchParamName: 's', barcodeOnly: false },
  { name: 'rojashop', domain: 'rojashop.com', type: 'woocommerce', searchUrl: 'https://rojashop.com/', searchParams: { post_type: 'product' }, searchParamName: 's', barcodeOnly: false },
  { name: 'sababeh', domain: 'www.sababeh.ir', type: 'woocommerce', searchUrl: 'https://www.sababeh.ir/', searchParams: { post_type: 'product' }, searchParamName: 's', barcodeOnly: false },
  { name: 'hanbana', domain: 'hanbana.ir', type: 'php_custom', searchUrl: 'https://hanbana.ir/index.php', searchParams: { p: 'search' }, searchParamName: 'srch-term', barcodeOnly: false },
  { name: 'martestan', domain: 'www.martestan.com', type: 'php_custom', searchUrl: 'https://www.martestan.com/search', searchParams: { catid: '', catseo: '', ajax: 'ok' }, searchParamName: 'title', barcodeOnly: false, imageDir: 'upload/product' },
  { name: 'sabad', domain: 'sabad.online', type: 'php_custom', searchUrl: 'https://sabad.online/product.php', searchParams: {}, searchParamName: 'product', barcodeOnly: true, imageDir: 'img/goods' },
  { name: 'shahremanmarket', domain: 'shahremanmarket.ir', type: 'php_custom', searchUrl: 'http://shahremanmarket.ir/index.php', searchParams: { p: 'search' }, searchParamName: 'srch-term', barcodeOnly: false },
];

async function fetchText(url: string, params: Record<string, string>, timeoutMs = SEARCH_TIMEOUT_MS): Promise<string | null> {
  try {
    const u = new URL(url);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    await limiter.wait(u.hostname);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(u.toString(), { headers: HEADERS, signal: controller.signal });
      if (resp.status !== 200) return null;
      return await resp.text();
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

/** rosheh.com is a Laravel+Inertia SPA — port of `_search_rosheh`. */
async function searchRosheh(barcode: string): Promise<ImageResult[]> {
  const url = `https://www.rosheh.com/products/${barcode}`;
  try {
    await limiter.wait('www.rosheh.com');
    const controller1 = new AbortController();
    const t1 = setTimeout(() => controller1.abort(), SEARCH_TIMEOUT_MS);
    const r1 = await fetch(url, { headers: { ...HEADERS, 'X-Inertia': 'true' }, signal: controller1.signal });
    clearTimeout(t1);
    if (r1.status === 404) return [];
    const version = r1.headers.get('x-inertia-version') ?? '';
    if (!version) return [];

    await limiter.wait('www.rosheh.com');
    const controller2 = new AbortController();
    const t2 = setTimeout(() => controller2.abort(), SEARCH_TIMEOUT_MS);
    const r2 = await fetch(url, {
      headers: { ...HEADERS, 'X-Inertia': 'true', 'X-Inertia-Version': version },
      signal: controller2.signal,
    });
    clearTimeout(t2);
    if (r2.status !== 200) return [];

    const data = (await r2.json()) as { props?: { model?: { sku?: unknown; medias?: { path?: string }[] } } };
    const model = data.props?.model ?? {};
    if (String(model.sku ?? '') !== String(barcode)) return [];
    const medias = model.medias ?? [];
    if (!medias.length) return [];
    const path = medias[0]?.path ?? '';
    if (!path) return [];
    const imgUrl = `https://www.rosheh.com${path}`;
    if (!isValidImg(imgUrl)) return [];
    return [{ url: imgUrl, productUrl: url, source: 'rosheh.com' }];
  } catch {
    return [];
  }
}

/** WooCommerce Store API SKU search — more reliable than template full-text search. Port of `_search_wc_store_api`. */
async function searchWcStoreApi(domain: string, barcode: string): Promise<ImageResult[]> {
  const text = await fetchText(`https://${domain}/wp-json/wc/store/v1/products`, { sku: barcode });
  if (!text) return [];
  try {
    const products = JSON.parse(text) as {
      sku?: unknown;
      permalink?: string;
      images?: { src?: string }[];
    }[];
    const results: ImageResult[] = [];
    for (const p of products) {
      if (String(p.sku ?? '') !== String(barcode)) continue;
      const productUrl = p.permalink ?? `https://${domain}`;
      for (const img of p.images ?? []) {
        if (img.src && isValidImg(img.src)) {
          results.push({ url: img.src, productUrl, source: domain });
        }
      }
    }
    return results;
  } catch {
    return [];
  }
}

export type WcStoreApiProduct = {
  name: string;
  permalink: string;
  categories: { id: number; name: string; link: string }[];
  brands: { name: string }[];
  images: { src?: string }[];
};

/**
 * Full WooCommerce Store API product lookup by SKU — port of
 * `product_categorizer.py`'s `_query_store_api`, sibling to
 * `searchWcStoreApi` above (which only extracts `images`, for the image
 * fetcher). Categorization needs `categories`/`brands`/`name`/`permalink`
 * too, so this returns the whole shape instead of duplicating the HTTP
 * plumbing per caller.
 */
export async function fetchWcStoreApiProduct(domain: string, barcode: string): Promise<WcStoreApiProduct | null> {
  const text = await fetchText(`https://${domain}/wp-json/wc/store/v1/products`, { sku: barcode });
  if (!text) return null;
  try {
    const products = JSON.parse(text) as {
      sku?: unknown;
      name?: string;
      permalink?: string;
      categories?: { id?: number; name?: string; link?: string }[];
      brands?: { name?: string }[];
      images?: { src?: string }[];
    }[];
    const match = products.find((p) => String(p.sku ?? '') === String(barcode));
    if (!match) return null;
    return {
      name: match.name ?? '',
      permalink: match.permalink ?? `https://${domain}`,
      categories: (match.categories ?? []).map((c) => ({ id: c.id ?? 0, name: c.name ?? '', link: c.link ?? '' })),
      brands: (match.brands ?? []).map((b) => ({ name: b.name ?? '' })),
      images: match.images ?? [],
    };
  } catch {
    return null;
  }
}

async function fetchOgImageFromProductPage(productUrl: string): Promise<string | null> {
  try {
    await limiter.wait(new URL(productUrl).hostname);
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
    const resp = await fetch(productUrl, { headers: HEADERS, signal: controller.signal });
    clearTimeout(t);
    if (resp.status !== 200) return null;
    const html = await resp.text();
    const m = html.match(/property="og:image"\s+content="([^"]+)"/);
    return m && isValidImg(m[1]) ? m[1] : null;
  } catch {
    return null;
  }
}

async function searchSite(site: IranianSite, barcode: string, name: string): Promise<ImageResult[]> {
  if (site.type === 'woocommerce') {
    const storeApiResults = await searchWcStoreApi(site.domain, barcode);
    if (storeApiResults.length) return storeApiResults;
  }

  let html = await fetchText(site.searchUrl, { ...site.searchParams, [site.searchParamName]: barcode });
  if (html === null) return [];

  let hasResults = !hasNoResultsMarker(html);
  let matchedByBarcode = hasResults;

  if (!hasResults && name && !site.barcodeOnly) {
    const html2 = await fetchText(site.searchUrl, { ...site.searchParams, [site.searchParamName]: name.slice(0, 50) });
    if (html2 && !hasNoResultsMarker(html2)) {
      html = html2;
      matchedByBarcode = false;
    } else {
      return [];
    }
  } else if (!hasResults) {
    return [];
  }

  const verifyBarcode = matchedByBarcode ? barcode : '';

  if (site.type === 'woocommerce') {
    return extractWcImages(html, site.domain, verifyBarcode);
  }

  const direct = extractPhpImages(html, site.domain, verifyBarcode, site.imageDir ?? 'Opitures');
  if (direct.length) return direct;

  // Some platforms (martestan) only show a thumbnail in the listing —
  // the real image is on the product page itself (port of the
  // `_extract_php_images` per-product og:image fallback).
  const prodLinks = [
    ...new Set([...html.matchAll(new RegExp(`href="(https?://${site.domain}/product/[^"]+)"`, 'g'))].map((m) => m[1])),
  ];
  const ambiguous = prodLinks.length > 1;
  const results: ImageResult[] = [];
  for (const productUrl of prodLinks.slice(0, 5)) {
    const imgUrl = await fetchOgImageFromProductPage(productUrl);
    if (imgUrl) results.push({ url: imgUrl, productUrl, source: site.domain, ...(ambiguous ? { ambiguous: true } : {}) });
  }
  return results.slice(0, 10);
}

const BLOCKED_DOMAINS_TTL_MS = 5 * 60_000;
let blockedDomainsCache: { domains: Set<string>; loadedAt: number } | null = null;

/** `source_domains` rows at `trustTier='blocked'` — cached for a run's duration (refreshed periodically) so a bulk run over thousands of barcodes doesn't hit the DB per barcode. */
async function getBlockedDomains(): Promise<Set<string>> {
  const now = Date.now();
  if (blockedDomainsCache && now - blockedDomainsCache.loadedAt < BLOCKED_DOMAINS_TTL_MS) {
    return blockedDomainsCache.domains;
  }
  const rows = await prisma.sourceDomain.findMany({ where: { trustTier: 'blocked' }, select: { domain: true } });
  blockedDomainsCache = { domains: new Set(rows.map((r) => r.domain)), loadedAt: now };
  return blockedDomainsCache.domains;
}

/** Searches all Iranian sites in parallel — port of `search_iranian_sites`. */
export async function searchIranianSites(barcode: string, name = '', maxResults = 8): Promise<ImageResult[]> {
  const blocked = await getBlockedDomains();
  const sites = IRANIAN_SITES.filter((site) => !blocked.has(site.domain));
  const tasks = [...sites.map((site) => searchSite(site, barcode, name)), ...(blocked.has('www.rosheh.com') ? [] : [searchRosheh(barcode)])];
  const settled = await Promise.allSettled(tasks);

  const allResults: ImageResult[] = [];
  const seenUrls = new Set<string>();
  for (const s of settled) {
    if (s.status !== 'fulfilled') continue;
    for (const r of s.value) {
      if (!seenUrls.has(r.url)) {
        seenUrls.add(r.url);
        allResults.push(r);
      }
    }
  }
  return allResults.slice(0, maxResults * 2);
}

export type DownloadedIranianImage = {
  url: string;
  buffer: Buffer;
  source: string;
  productUrl: string;
};

export async function downloadIranianImage(url: string): Promise<Buffer | null> {
  try {
    return await withRetry(
      async () => {
        await limiter.wait(new URL(url).hostname);
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
        try {
          const resp = await fetch(url, { headers: HEADERS, signal: controller.signal });
          if (resp.status !== 200) throw new Error(`http_${resp.status}`);
          const buffer = Buffer.from(await resp.arrayBuffer());
          if (buffer.length < 5000) throw new Error('too_small');
          return buffer;
        } finally {
          clearTimeout(t);
        }
      },
      { attempts: 1 },
    );
  } catch {
    return null;
  }
}

/** Searches + downloads candidate images from Iranian sites — port of `fetch_and_download`. */
export async function fetchAndDownload(barcode: string, name: string, maxResults = 5): Promise<DownloadedIranianImage[]> {
  const candidates = await searchIranianSites(barcode, name, maxResults);
  if (!candidates.length) return [];

  const downloaded: DownloadedIranianImage[] = [];
  const settled = await Promise.allSettled(
    candidates.slice(0, maxResults * 2).map(async (c) => ({ candidate: c, buffer: await downloadIranianImage(c.url) })),
  );
  for (const s of settled) {
    if (s.status !== 'fulfilled' || !s.value.buffer) continue;
    downloaded.push({
      url: s.value.candidate.url,
      buffer: s.value.buffer,
      source: s.value.candidate.source || 'iranian_site',
      productUrl: s.value.candidate.productUrl || '',
    });
    if (downloaded.length >= maxResults) break;
  }
  return downloaded;
}
