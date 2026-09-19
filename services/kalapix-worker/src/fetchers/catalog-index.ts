/**
 * ایندکس کاتالوگ — بخش I/O: crawl صفحه‌به‌صفحهٔ کاتالوگ یک فروشگاه و
 * ذخیره/بارگذاری ایندکس روی دیسک. منطق خالص در `catalog-index-core.ts`.
 *
 * ⚠️ این مسیر **بار بیشتری روی فروشگاه می‌گذارد** تا چند lookup تکی — یک
 * کاتالوگ ۱۸ هزارتایی یعنی ۱۸۵ درخواست. سه قید برای همین هست:
 *   ۱. تأخیر مؤدبانهٔ per-domain بین صفحات (پیش‌فرض ۱ ثانیه).
 *   ۲. سقف صفحه per-domain، تا یک فروشگاه غول اجرا را نبلعد.
 *   ۳. اگر فروشگاه endpoint فهرست را نداد، **هیچ retry تهاجمی‌ای نمی‌زنیم** —
 *      `supported:false` برمی‌گردد و فراخوان به پروب per-barcode قبلی
 *      برمی‌گردد (`probeShopifyStore` / Store API تکی).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RateLimiter } from '@atlas/scraper';
import {
  isIndexStale,
  parseShopifyCatalogPage,
  parseWooCatalogPage,
  type CatalogEntry,
  type DomainCatalogIndex,
  type WooProduct,
} from './catalog-index-core';
import type { ShopifyProductsResponse } from './shopify-core';

const UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';
const PAGE_TIMEOUT_MS = Number(process.env['CATALOG_PAGE_TIMEOUT_MS'] ?? 20_000);
/** فاصلهٔ مؤدبانه بین دو صفحهٔ **یک** دامنه. دامنه‌های مختلف هم‌زمان‌اند. */
const PAGE_DELAY_MS = Number(process.env['CATALOG_PAGE_DELAY_MS'] ?? 1000);
/** سقف سخت صفحه به‌ازای هر دامنه — جلوی بلعیده‌شدن اجرا توسط یک فروشگاه غول. */
export const MAX_PAGES_PER_DOMAIN = Number(process.env['CATALOG_MAX_PAGES'] ?? 250);
const WOO_PER_PAGE = 100;
const SHOPIFY_PER_PAGE = 250;
/** ایندکس کهنه‌تر از این دوباره crawl می‌شود. پیش‌فرض ۷ روز. */
export const INDEX_TTL_MS = Number(process.env['CATALOG_INDEX_TTL_MS'] ?? 7 * 24 * 60 * 60 * 1000);
export const INDEX_DIR = process.env['CATALOG_INDEX_DIR'] ?? '/tmp/kalapix-catalog-index';

const pageLimiter = new RateLimiter(PAGE_DELAY_MS);

type FetchedPage = { status: number | null; body: unknown; totalPages: number | null };

async function fetchPage(url: string): Promise<FetchedPage> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PAGE_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: controller.signal });
    if (resp.status !== 200) return { status: resp.status, body: null, totalPages: null };
    const totalPagesHeader = resp.headers.get('x-wp-totalpages');
    const totalPages = totalPagesHeader ? Number(totalPagesHeader) : null;
    return { status: 200, body: JSON.parse(await resp.text()) as unknown, totalPages: Number.isFinite(totalPages) ? totalPages : null };
  } catch {
    return { status: null, body: null, totalPages: null };
  } finally {
    clearTimeout(timer);
  }
}

export type CrawlResult =
  | { supported: true; index: DomainCatalogIndex }
  /** فروشگاه endpoint فهرست را نداد — فراخوان باید به پروب per-barcode برگردد. */
  | { supported: false; reason: string };

/** crawl کاتالوگ ووکامرس: `x-wp-totalpages` تعداد صفحات را از همان صفحهٔ اول می‌دهد. */
async function crawlWoo(domain: string, maxPages: number): Promise<CrawlResult> {
  const entries: CatalogEntry[] = [];
  let productsSeen = 0;
  let pagesTotal: number | null = null;
  let page = 1;

  for (; page <= maxPages; page++) {
    await pageLimiter.wait(domain);
    const url = `https://${domain}/wp-json/wc/store/v1/products?per_page=${WOO_PER_PAGE}&page=${page}`;
    const { status, body, totalPages } = await fetchPage(url);

    if (page === 1) {
      if (status !== 200 || !Array.isArray(body)) return { supported: false, reason: `Store API ووکامرس پاسخ فهرست نداد (HTTP ${status})` };
      pagesTotal = totalPages;
    }
    // از صفحهٔ دوم به بعد، خطا فقط یعنی «همین‌قدر که گرفتیم» — نه شکست کامل.
    if (status !== 200 || !Array.isArray(body)) break;

    const products = body as WooProduct[];
    if (!products.length) break;
    productsSeen += products.length;
    entries.push(...parseWooCatalogPage(products, domain));
    if (products.length < WOO_PER_PAGE) break;
    if (pagesTotal !== null && page >= pagesTotal) break;
  }

  const pagesFetched = Math.min(page, maxPages);
  return {
    supported: true,
    index: {
      domain,
      platform: 'woocommerce',
      fetchedAt: new Date().toISOString(),
      pagesFetched,
      pagesTotal,
      truncated: pagesTotal !== null && pagesTotal > pagesFetched,
      productsSeen,
      entries,
    },
  };
}

/** crawl کاتالوگ شاپیفای: تعداد صفحات اعلام نمی‌شود، تا صفحهٔ خالی جلو می‌رویم. */
async function crawlShopify(domain: string, maxPages: number): Promise<CrawlResult> {
  const entries: CatalogEntry[] = [];
  let productsSeen = 0;
  let page = 1;
  let lastPageFull = false;

  for (; page <= maxPages; page++) {
    await pageLimiter.wait(domain);
    const { status, body } = await fetchPage(`https://${domain}/products.json?limit=${SHOPIFY_PER_PAGE}&page=${page}`);
    const parsed = body as ShopifyProductsResponse | null;

    if (page === 1 && (status !== 200 || !Array.isArray(parsed?.products))) {
      return { supported: false, reason: `/products.json پاسخ فهرست نداد (HTTP ${status})` };
    }
    if (status !== 200 || !Array.isArray(parsed?.products)) break;

    const products = parsed.products;
    if (!products.length) break;
    productsSeen += products.length;
    entries.push(...parseShopifyCatalogPage(parsed, domain));
    lastPageFull = products.length >= SHOPIFY_PER_PAGE;
    if (!lastPageFull) break;
  }

  const pagesFetched = Math.min(page, maxPages);
  return {
    supported: true,
    index: {
      domain,
      platform: 'shopify',
      fetchedAt: new Date().toISOString(),
      pagesFetched,
      pagesTotal: null,
      // شاپیفای تعداد کل را نمی‌گوید: اگر به سقف خوردیم و آخرین صفحه پر بود،
      // یعنی قطعاً چیزی جا مانده.
      truncated: pagesFetched >= maxPages && lastPageFull,
      productsSeen,
      entries,
    },
  };
}

export async function crawlDomainCatalog(
  domain: string,
  platform: 'woocommerce' | 'shopify',
  maxPages = MAX_PAGES_PER_DOMAIN,
): Promise<CrawlResult> {
  return platform === 'shopify' ? crawlShopify(domain, maxPages) : crawlWoo(domain, maxPages);
}

// ---------------------------------------------------------------------------
// ذخیره روی دیسک
//
// عمداً جدول جدید Prisma نساختیم: اسکیمای kalapix بین چند نشست موازی مشترک
// است و یک migration فقط برای کش، ریسک بی‌دلیلی است. فایل JSON به‌ازای هر
// دامنه، با `fetchedAt` برای TTL، همان کار را می‌کند و اجرای بعدی تقریباً
// رایگان است. اگر این ایندکس بعداً در مسیر runtime ورکر لازم شد، ارتقایش به
// جدول قدم بعدی است.
// ---------------------------------------------------------------------------

function indexPath(domain: string): string {
  return join(INDEX_DIR, `${domain.replace(/[^a-z0-9.-]/gi, '_')}.json`);
}

export function saveIndex(index: DomainCatalogIndex): void {
  mkdirSync(INDEX_DIR, { recursive: true });
  writeFileSync(indexPath(index.domain), JSON.stringify(index));
}

export function loadIndex(domain: string): DomainCatalogIndex | null {
  const path = indexPath(domain);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf-8')) as DomainCatalogIndex;
  } catch {
    return null;
  }
}

/** ایندکس تازهٔ روی دیسک (کهنه‌ها رد می‌شوند). */
export function loadFreshIndexes(ttlMs = INDEX_TTL_MS): DomainCatalogIndex[] {
  if (!existsSync(INDEX_DIR)) return [];
  const out: DomainCatalogIndex[] = [];
  for (const file of readdirSync(INDEX_DIR)) {
    if (!file.endsWith('.json')) continue;
    try {
      const idx = JSON.parse(readFileSync(join(INDEX_DIR, file), 'utf-8')) as DomainCatalogIndex;
      if (!isIndexStale(idx, ttlMs)) out.push(idx);
    } catch {
      // فایل خراب = انگار نیست؛ اجرای بعدی دوباره crawl می‌کند
    }
  }
  return out;
}
