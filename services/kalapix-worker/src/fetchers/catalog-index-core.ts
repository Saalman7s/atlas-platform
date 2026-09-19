/**
 * ایندکس کاتالوگ — بخش خالص (بدون I/O).
 *
 * چرا این وجود دارد: پروب `بارکد × دامنه` ذاتاً ضربی است. روی شکاف ۱٬۶۰۱
 * بارکدی و ۳۴ دامنه یعنی ≈۵۴٬۰۰۰ درخواست (اندازه‌گیری‌شده: ~۲۰ ثانیه به‌ازای
 * هر بارکد ⇒ ~۹ ساعت). ولی هر دو پلتفرم **کل کاتالوگ را صفحه‌بندی‌شده**
 * می‌دهند: `wecobox.com` کل ۱۸٬۴۹۱ محصولش را در ۱۸۵ درخواست می‌دهد
 * (`x-wp-totalpages`). پس یک‌بار crawl + تطبیق محلی، هزینه را از ضربی به
 * **جمعی** تبدیل می‌کند — روی ۳۴ دامنه چند هزار درخواست به‌جای ۵۴٬۰۰۰.
 *
 * مزیت جانبی: وقتی ایندکس ساخته شد، تطبیق محلی است — پس می‌شود **کل**
 * محصولات فروشگاه را تطبیق داد، نه فقط بارکدهای شکاف.
 *
 * ایندکس محصول‌به‌محصول ذخیره می‌شود، نه بارکدبه‌بارکد، چون یک بارکد ممکن
 * است در چند دامنه پیدا شود و هر کدام کاندیدای جداگانه‌ای است.
 */
import { isValidImg, type ImageResult } from './iranian-core';
import type { ShopifyProductsResponse } from './shopify-core';
import { extractShopifyImages } from './shopify-core';

/** یک ردیف ایندکس: «این دامنه برای این بارکد این تصویرها را دارد». */
export type CatalogEntry = {
  barcode: string;
  productUrl: string;
  imageUrls: string[];
  /**
   * نام محصول در خود فروشگاه. ذخیره‌اش در crawl رایگان است ولی بدون آن
   * نمی‌شود پرسید «آیا `sku` این فروشگاه واقعاً EAN است یا یک کد داخلی که
   * تصادفاً با بارکد ما برخورد کرده؟» — و همین سؤال، تنها اعتبارسنجی
   * خودکار یک دامنه است. خالی می‌ماند اگر فروشگاه نام نداده باشد.
   */
  name: string;
};

/** ایندکس یک دامنه، به‌علاوهٔ متادیتای لازم برای TTL و گزارش. */
export type DomainCatalogIndex = {
  domain: string;
  platform: 'woocommerce' | 'shopify';
  fetchedAt: string;
  /** صفحاتی که واقعاً خوانده شد. */
  pagesFetched: number;
  /** کل صفحات اعلام‌شدهٔ فروشگاه — اگر بیشتر از `pagesFetched` باشد یعنی به سقف خوردیم. */
  pagesTotal: number | null;
  truncated: boolean;
  productsSeen: number;
  entries: CatalogEntry[];
};

/** پاسخ یک صفحهٔ Store API ووکامرس — فقط فیلدهایی که لازم داریم. */
export type WooProduct = {
  sku?: unknown;
  name?: string;
  permalink?: string;
  images?: { src?: string }[];
};

/**
 * بارکد را نرمال می‌کند تا تطبیق محلی به فاصله/صفر پیشوند حساس نباشد.
 * برمی‌گرداند `null` برای چیزی که اصلاً بارکد نیست (خالی، غیرعددی، یا
 * کوتاه‌تر از ۸ رقم — همان کف کدهای داخلی که پایلوت‌ها یاد گرفتند رد کنند).
 */
export function normalizeBarcode(raw: unknown): string | null {
  const s = String(raw ?? '').trim();
  if (!/^[0-9]{8,14}$/.test(s)) return null;
  return s;
}

function dedupValidImages(urls: (string | undefined)[]): string[] {
  const out: string[] = [];
  for (const url of urls) {
    if (url && isValidImg(url) && !out.includes(url)) out.push(url);
  }
  return out;
}

/**
 * یک صفحهٔ `/wp-json/wc/store/v1/products` را به ردیف‌های ایندکس تبدیل
 * می‌کند. محصول بدون `sku` معتبر یا بدون تصویر معتبر رد می‌شود — در همان
 * صفحهٔ آزمایشی wecobox هر دو حالت دیده شد (۲ بدون sku، ۱۵ بدون تصویر).
 */
export function parseWooCatalogPage(products: WooProduct[], domain: string): CatalogEntry[] {
  const entries: CatalogEntry[] = [];
  for (const p of products) {
    const barcode = normalizeBarcode(p.sku);
    if (!barcode) continue;
    const imageUrls = dedupValidImages((p.images ?? []).map((i) => i.src));
    if (!imageUrls.length) continue;
    entries.push({ barcode, productUrl: p.permalink ?? `https://${domain}`, imageUrls, name: p.name ?? '' });
  }
  return entries;
}

/**
 * یک صفحهٔ `/products.json` شاپیفای را به ردیف‌های ایندکس تبدیل می‌کند.
 * بارکد در شاپیفای روی `variants[]` است، نه خود محصول — پس یک محصول ممکن
 * است چند بارکد بدهد و همان تصویرها را به هرکدام نسبت می‌دهیم (همان کاری
 * که `probeShopifyStore` موقع تطبیق تکی می‌کرد).
 */
export function parseShopifyCatalogPage(page: ShopifyProductsResponse, domain: string): CatalogEntry[] {
  const entries: CatalogEntry[] = [];
  for (const product of page.products ?? []) {
    const images: ImageResult[] = extractShopifyImages(product, domain);
    if (!images.length) continue;
    const seenBarcodes = new Set<string>();
    for (const variant of product.variants ?? []) {
      const barcode = normalizeBarcode(variant.barcode);
      if (!barcode || seenBarcodes.has(barcode)) continue;
      seenBarcodes.add(barcode);
      entries.push({ barcode, productUrl: images[0]!.productUrl, imageUrls: images.map((i) => i.url), name: product.title ?? '' });
    }
  }
  return entries;
}

/** ایندکس چنددامنه‌ای، آمادهٔ lookup محلی: بارکد ⇒ همهٔ دامنه‌هایی که دارندش. */
export type MergedIndex = Map<string, { domain: string; entry: CatalogEntry }[]>;

/**
 * ایندکس دامنه‌ها را در یک نگاشت محلی ادغام می‌کند. ترتیب دامنه‌ها در ورودی
 * حفظ می‌شود — یعنی فراخوان می‌تواند `trusted` را اول بگذارد و اولین نتیجهٔ
 * lookup همان معتبرترین باشد.
 */
export function mergeIndexes(indexes: DomainCatalogIndex[]): MergedIndex {
  const merged: MergedIndex = new Map();
  for (const idx of indexes) {
    for (const entry of idx.entries) {
      const list = merged.get(entry.barcode);
      if (list) list.push({ domain: idx.domain, entry });
      else merged.set(entry.barcode, [{ domain: idx.domain, entry }]);
    }
  }
  return merged;
}

/** نتیجهٔ تطبیق محلی یک بارکد — همان شکل `ImageResult` که بقیهٔ مسیر می‌فهمد. */
export function lookupBarcode(merged: MergedIndex, barcode: string): { domain: string; results: ImageResult[] } | null {
  const hits = merged.get(barcode);
  if (!hits?.length) return null;
  const first = hits[0]!;
  return {
    domain: first.domain,
    results: first.entry.imageUrls.map((url) => ({ url, productUrl: first.entry.productUrl, source: first.domain })),
  };
}

/** ایندکس کهنه‌تر از TTL باید دوباره crawl شود. */
export function isIndexStale(index: DomainCatalogIndex, ttlMs: number, now = Date.now()): boolean {
  const fetchedAt = Date.parse(index.fetchedAt);
  if (Number.isNaN(fetchedAt)) return true;
  return now - fetchedAt > ttlMs;
}
