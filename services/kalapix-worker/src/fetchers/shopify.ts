import { RateLimiter } from '@atlas/scraper';
import { type ImageResult } from './iranian-core';
import { extractShopifyImages, findProductByBarcode, type ShopifyProductsResponse } from './shopify-core';

const UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';
const FETCH_TIMEOUT_MS = 12_000;
const PRODUCTS_PER_PAGE = 250;

/**
 * شمار صفحه‌ای که برای هر دامنه امتحان می‌شود. `/products.json` صفحه‌بندی
 * دارد ولی هیچ جست‌وجوی مستقیم بر اساس بارکد ندارد — تنها راه، پیمایش کل
 * کاتالوگ و تطبیق `barcode` در `variants[]` هر صفحه است. برای جلوگیری از
 * fetch نامحدود روی فروشگاه‌های بزرگ، پیمایش به ۴ صفحه (حداکثر ۱٬۰۰۰
 * محصول) محدود شده. این قابل قبول است چون این تابع تنها روی دامنه‌هایی صدا
 * زده می‌شود که خودِ حلقهٔ کشف (discovery.ts) آن‌ها را دقیقاً برای همین بارکد
 * از نتایج گوگل استخراج کرده — یعنی احتمال وجود محصول در آن دامنه از قبل
 * با یک سیگنال مستقل (نتیجهٔ گوگل) تأیید شده، نه یک حدس کور روی کل اینترنت.
 * اگر بعداً معلوم شد فروشگاه‌های بزرگ همین‌جا از دست می‌روند، راه‌حل درست
 * جست‌وجوی گوگل با `site:<domain>` + بارکد است، نه بالابردن این عدد.
 */
const MAX_PAGES = 4;

// Shared across the whole process lifetime — هر دامنه حداکثر یک درخواست هر ۱۵۰۰ میلی‌ثانیه.
const limiter = new RateLimiter(1500);

async function fetchProductsPage(domain: string, page: number): Promise<ShopifyProductsResponse | null> {
  await limiter.wait(domain);
  const url = `https://${domain}/products.json?limit=${PRODUCTS_PER_PAGE}&page=${page}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: controller.signal });
    if (resp.status !== 200) return null;
    const text = await resp.text();
    const parsed = JSON.parse(text) as ShopifyProductsResponse;
    if (!Array.isArray(parsed.products)) return null;
    return parsed;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export type ShopifyProbeResult = {
  /** آیا `/products.json` اصلاً پاسخ Shopify معتبر داد — سیگنال ثبت `platform='shopify'`. */
  isShopify: boolean;
  matched: ImageResult[];
};

/**
 * پیمایش کاتالوگ Shopify یک دامنه و تطبیق دقیق بارکد در `variants[]` — همان
 * تطبیق دقیقی که `searchWcStoreApi` روی `sku` انجام می‌دهد، برای فروشگاه‌های
 * بین‌المللی Shopify. Port از هیچ‌کدام از فایل‌های پایتون نیست — پیاده‌سازی
 * جدید طبق docs/kalapix/IMAGE_COVERAGE_STRATEGY.md §۵-ب.
 */
export async function probeShopifyStore(domain: string, barcode: string): Promise<ShopifyProbeResult> {
  const first = await fetchProductsPage(domain, 1);
  if (!first) return { isShopify: false, matched: [] };

  let page = first;
  let pageNum = 1;
  for (;;) {
    const products = page.products ?? [];
    const match = findProductByBarcode(products, barcode);
    if (match) return { isShopify: true, matched: extractShopifyImages(match, domain) };

    if (products.length < PRODUCTS_PER_PAGE || pageNum >= MAX_PAGES) break;
    pageNum++;
    const next = await fetchProductsPage(domain, pageNum);
    if (!next) break;
    page = next;
  }

  return { isShopify: true, matched: [] };
}
