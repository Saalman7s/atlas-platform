import { createHash } from 'node:crypto';
import { withRetry } from '@atlas/scraper';
import { WooCommerceClient } from '@atlas/woocommerce';
import { prisma } from '../prisma';
import { s3, KALAPIX_IMAGES_BUCKET } from '../s3';
import { decryptSiteCredentials } from '../sync/site-credentials';
import { syncStoreProduct } from '../sync/sync-product';
import {
  makeKeywordQuery,
  normalizeWcNameForSnappSearch,
  buildSnappQueries,
  scoreSnappMatch,
  type SnappSearchResult,
  type SnappScoredMatch,
} from './snapp-core';

export { makeKeywordQuery };

const SNAPP_CDN = 'https://static.snapp.express/product-hub';
const SNAPP_PRODUCT_API = 'https://api.snapp.express/express-search/v1/pb/products';
const SNAPP_SEARCH_API = 'https://api.snapp.express/mobile/v3/search';
const DEFAULT_LAT = '36.288779';
const DEFAULT_LONG = '59.572792';

// A handful of hash prefixes observed on real Snapp CDN URLs during the
// Python migration's manual investigation — some barcodes only resolve
// with one of these prepended.
const KNOWN_HASH_PREFIXES = ['4b402d04', '19d29226', '10b6185e'];
const CDN_EXTENSIONS = ['jpg', 'png', 'jpeg', 'webp'];

const HEADERS: Record<string, string> = {
  'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'fa-IR,fa;q=0.9,en-US;q=0.8',
  Origin: 'https://express.snapp.market',
  Referer: 'https://express.snapp.market/',
};

async function fetchWithTimeout(url: string, timeoutMs: number, headers: Record<string, string> = HEADERS): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { headers, signal: controller.signal });
    return resp;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Strategy 3 — attempts a direct CDN download by barcode (with/without known hash prefixes). Port of `_try_barcode_cdn`. */
export async function tryBarcodeCdn(barcode: string): Promise<{ buffer: Buffer; url: string } | null> {
  const candidateUrls = [
    ...CDN_EXTENSIONS.map((ext) => `${SNAPP_CDN}/${barcode}.${ext}`),
    ...KNOWN_HASH_PREFIXES.flatMap((prefix) => CDN_EXTENSIONS.map((ext) => `${SNAPP_CDN}/${prefix}_${barcode}.${ext}`)),
  ];
  for (const url of candidateUrls) {
    const resp = await fetchWithTimeout(url, 8000);
    if (resp?.status === 200) {
      const buffer = Buffer.from(await resp.arrayBuffer());
      if (buffer.length > 5000) return { buffer, url };
    }
  }
  return null;
}

type SnappProductApiResponse = {
  id: number;
  title?: string;
  images?: { main: string }[];
  brand_title?: string;
  category_title?: string;
  [key: string]: unknown;
};

/** Strategy 2 — direct product fetch by Snapp's own product id. Port of `fetch_by_product_id`. */
export async function fetchByProductId(snappProductId: number): Promise<SnappProductApiResponse | null> {
  const url = new URL(`${SNAPP_PRODUCT_API}/${snappProductId}`);
  url.searchParams.set('lat', DEFAULT_LAT);
  url.searchParams.set('long', DEFAULT_LONG);
  const resp = await fetchWithTimeout(url.toString(), 10_000);
  if (resp?.status !== 200) return null;
  const data = (await resp.json()) as SnappProductApiResponse;
  return data.images?.length ? data : null;
}

export async function downloadImageFromUrl(imgUrl: string): Promise<Buffer | null> {
  const resp = await fetchWithTimeout(imgUrl, 15_000);
  if (resp?.status !== 200) return null;
  const buffer = Buffer.from(await resp.arrayBuffer());
  return buffer.length > 5000 ? buffer : null;
}

/** Search API — port of `search_snapp`. */
export async function searchSnapp(query: string, lat = DEFAULT_LAT, long = DEFAULT_LONG, size = 50): Promise<SnappSearchResult[]> {
  const url = new URL(SNAPP_SEARCH_API);
  const params: Record<string, string> = {
    query, superType: '[4]', new_design: '0', lat, long, new_search: '1', page: '0',
    pro_discount: '0', size: String(size), source: '2', client: 'PWA', deviceType: 'PWA',
    appVersion: '1.385.0', UDID: '3d2387d5-979f-460f-afcc-20dfefd7fa29',
  };
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const resp = await fetchWithTimeout(url.toString(), 12_000);
  if (resp?.status !== 200) return [];

  type ApiVendor = { products?: ApiProduct[] };
  type ApiProduct = {
    id: number; title?: string; brand?: string; brand_id?: number; price?: number;
    images?: { main?: string }[]; root_category_title?: string; menu_category_title?: string; product_entity?: string;
  };
  const data = (await resp.json()) as {
    data?: { vendor_product_variations?: { items?: ApiVendor[] } };
  };

  const items = data.data?.vendor_product_variations?.items ?? [];
  const seenIds = new Set<number>();
  const products: SnappSearchResult[] = [];
  for (const vendor of items) {
    for (const p of vendor.products ?? []) {
      if (seenIds.has(p.id)) continue;
      seenIds.add(p.id);
      products.push({
        id: p.id,
        title: p.title ?? '',
        brandTitle: p.brand ?? '',
        brandId: p.brand_id ?? null,
        price: p.price ?? 0,
        imageUrl: p.images?.[0]?.main ?? '',
        categoryTitle: p.root_category_title ?? '',
        subcategoryTitle: p.menu_category_title ?? '',
        productEntity: p.product_entity ?? '',
      });
    }
  }
  return products;
}

/** Full name+price matching flow — port of `search_and_match`. */
export async function searchAndMatch(wcName: string, wcPrice: number, lat = DEFAULT_LAT, long = DEFAULT_LONG): Promise<SnappScoredMatch | null> {
  const { normWcName, altName } = normalizeWcNameForSnappSearch(wcName);
  const queries = buildSnappQueries(normWcName, altName);

  const seenIds = new Set<number>();
  const allResults: SnappSearchResult[] = [];
  for (const query of queries) {
    const results = await searchSnapp(query, lat, long, 50);
    for (const p of results) {
      if (!seenIds.has(p.id)) {
        seenIds.add(p.id);
        allResults.push(p);
      }
    }
  }
  if (!allResults.length) return null;

  return scoreSnappMatch(normWcName, wcPrice, allResults);
}

type SavedImageInput = { barcode: string; buffer: Buffer; extension: string; matchMethod: string; matchConfidence: number };

/** Writes a downloaded Snapp image to MinIO + Prisma (Image + Match) — port of `_save_to_db`/`_save_image_file`. */
async function saveSnappImageToDb({ barcode, buffer, extension, matchMethod, matchConfidence }: SavedImageInput): Promise<number | null> {
  const existing = await prisma.image.findFirst({ where: { barcode, source: 'snapp' } });
  if (existing) return existing.id;

  const sha256Hash = createHash('sha256').update(buffer).digest('hex');
  const image = await prisma.image.create({
    data: {
      filename: '',
      filepath: `snapp:${barcode}:${Date.now()}`,
      storageKey: '',
      barcode,
      fileSize: buffer.length,
      sha256Hash,
      extension: `.${extension}`,
      source: 'snapp',
      verified: false,
    },
  });

  const storageKey = `${barcode}/${image.id}.${extension}`;
  await s3.upload({ bucket: KALAPIX_IMAGES_BUCKET, fileName: storageKey, file: buffer, contentType: `image/${extension === 'jpg' ? 'jpeg' : extension}` });
  await prisma.image.update({ where: { id: image.id }, data: { storageKey, filename: storageKey.split('/').pop() } });

  const product = await prisma.product.findFirst({ where: { barcode } });
  if (product) {
    await prisma.match
      .create({ data: { productId: product.id, imageId: image.id, method: matchMethod, confidence: matchConfidence, slot: 1 } })
      .catch(() => undefined);
  }

  return image.id;
}

/** Upserts the raw Snapp product payload + a pending SnappMatch — port of `_save_snapp_match`. */
async function saveSnappMatch(barcode: string, snappData: SnappProductApiResponse, matchScore: number, matchMethod: string): Promise<void> {
  const snappProduct = await prisma.snappProduct.upsert({
    where: { snappId: snappData.id },
    create: {
      snappId: snappData.id,
      title: snappData.title ?? '',
      brandTitle: (snappData['brand_title'] as string) ?? '',
      categoryTitle: (snappData['category_title'] as string) ?? '',
      rawJson: snappData as object,
    },
    update: {
      title: snappData.title ?? '',
      rawJson: snappData as object,
    },
  });

  const storeProduct = await prisma.storeProduct.findFirst({ where: { barcode } });
  if (!storeProduct) return;

  await prisma.snappMatch.upsert({
    where: { storeProductId: storeProduct.id },
    create: { storeProductId: storeProduct.id, snappProductId: snappProduct.id, matchScore, matchMethod, status: 'pending' },
    update: { snappProductId: snappProduct.id, matchScore, matchMethod },
  });
}

export type FetchForBarcodeResult = {
  status: 'downloaded' | 'not_found';
  barcode: string;
  imageId: number | null;
  url: string | null;
  strategy: 'product_id' | 'barcode_cdn' | null;
};

/**
 * Main per-barcode job — port of `fetch_for_barcode`: tries the product-ID
 * strategy first (if a Snapp product id is already known), then the raw
 * barcode-CDN strategy.
 */
export async function fetchForBarcode(barcode: string, snappProductId?: number): Promise<FetchForBarcodeResult> {
  if (snappProductId) {
    const productData = await fetchByProductId(snappProductId);
    const imgUrl = productData?.images?.[0]?.main;
    if (productData && imgUrl) {
      const buffer = await downloadImageFromUrl(imgUrl);
      if (buffer) {
        const extension = imgUrl.split('.').pop()?.split('?')[0] || 'jpg';
        const imageId = await saveSnappImageToDb({ barcode, buffer, extension, matchMethod: 'snapp', matchConfidence: 0.85 });
        await saveSnappMatch(barcode, productData, 1.0, 'product_id');
        return { status: 'downloaded', barcode, imageId, url: imgUrl, strategy: 'product_id' };
      }
    }
  }

  const cdnResult = await tryBarcodeCdn(barcode);
  if (cdnResult) {
    const extension = cdnResult.url.split('.').pop()?.split('?')[0] || 'jpg';
    const imageId = await saveSnappImageToDb({
      barcode,
      buffer: cdnResult.buffer,
      extension,
      matchMethod: 'snapp',
      matchConfidence: 0.85,
    });
    return { status: 'downloaded', barcode, imageId, url: cdnResult.url, strategy: 'barcode_cdn' };
  }

  return { status: 'not_found', barcode, imageId: null, url: null, strategy: null };
}

/**
 * Bulk WooCommerce price cache — port of `bulk_cache_wc_prices`, rebuilt on
 * top of `@atlas/woocommerce`'s `WooCommerceClient.getAllProducts()`
 * (paginated already) instead of raw REST calls. `_get_wc_live_price`'s
 * single-product live-refresh path (`_fetch_wc_price_live`) is not ported —
 * it was a fallback used only inside Python's now-unported
 * `fetch_missing_images` batch loop, superseded here by per-barcode BullMQ
 * jobs; the bulk cache below covers the actual price-matching need for
 * `searchAndMatch`.
 */
export async function bulkCacheWcPrices(siteId: number, limit = 500): Promise<{ cached: number; total: number }> {
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site) return { cached: 0, total: 0 };

  const creds = decryptSiteCredentials(site);
  const client = new WooCommerceClient({ wpUrl: creds.wpUrl, wcKey: creds.wcKey, wcSecret: creds.wcSecret });

  const products = await withRetry(() => client.getAllProducts(100), { attempts: 2 });
  const bySku = new Map<string, { wpId: number; price: number }>();
  const byWpId = new Map<number, number>();
  for (const p of products) {
    const priceRaw = (p['price'] as string) || (p['regular_price'] as string);
    const price = priceRaw ? Math.trunc(Number(priceRaw)) : 0;
    if (price > 0) {
      byWpId.set(p.id, price);
      if (p.sku) bySku.set(p.sku, { wpId: p.id, price });
    }
  }

  const storeProducts = await prisma.storeProduct.findMany({ where: { siteId }, take: limit });
  let cached = 0;
  for (const sp of storeProducts) {
    let price: number | null = null;
    let wpProductId = sp.wpProductId;

    if (wpProductId && byWpId.has(wpProductId)) {
      price = byWpId.get(wpProductId)!;
    } else if (sp.sku && bySku.has(sp.sku)) {
      const match = bySku.get(sp.sku)!;
      price = match.price;
      wpProductId = match.wpId;
    }

    if (price && price > 0) {
      await prisma.storeProduct.update({
        where: { id: sp.id },
        data: { livePrice: price, livePriceAt: new Date(), wpProductId },
      });
      cached++;
    }
  }

  return { cached, total: storeProducts.length };
}

/**
 * Syncs WooCommerce for store products whose (verified) image came from
 * Snapp — port of `sync_snapp_products`, delegating to the already-ported
 * `syncStoreProduct` (phase 5) instead of re-implementing sync.
 */
export async function syncSnappProducts(siteId: number): Promise<{ synced: number; failed: number }> {
  const rows = await prisma.storeProduct.findMany({
    where: {
      siteId,
      barcode: {
        in: (
          await prisma.product.findMany({
            where: {
              matches: { some: { image: { source: 'snapp', verified: true } } },
            },
            select: { barcode: true },
          })
        ).map((p) => p.barcode),
      },
    },
  });

  let synced = 0;
  let failed = 0;
  for (const row of rows) {
    const ok = await syncStoreProduct(siteId, row.id, 1);
    if (ok) synced++;
    else failed++;
  }
  return { synced, failed };
}
