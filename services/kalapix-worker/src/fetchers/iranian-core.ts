/**
 * Pure HTML-parsing helpers ported from iranian_fetcher.py — no network
 * calls. See iranian.ts for the HTTP orchestration that calls these.
 */

export type ImageResult = {
  url: string;
  productUrl: string;
  source: string;
  ambiguous?: boolean;
};

const IMG_BLACKLIST = [
  'placeholder', 'logo', 'banner', 'icon', 'cropped-fav',
  'loading', 'spinner', 'avatar', 'flag', 'ajax-loader',
  'woocommerce-placeholder', 'darhalakasi', 'در-حال-عکاسی',
  'coming-soon', 'no-image', 'noimage', 'default-product',
];

export const NO_RESULT_MARKERS = [
  'یافت نشد', 'نتیجه\u200cای یافت نشد', 'woocommerce-no-products-found',
  'no products were found', 'هیچ محصولی پیدا نشد', 'محصولی یافت نشد',
  'موردی یافت نشد', 'چیزی پیدا نشد', 'nothing was found',
  'no results found', '0 نتیجه', 'صفر نتیجه',
  'goods/_0.png',
];

/**
 * Whether a search-results page shows no results. Must be checked on its
 * own — NOT as a fallback after "does the html contain the barcode", since
 * a "not found" page for a barcode-only search commonly echoes the barcode
 * itself (e.g. inside the failed search term or a hidden input), which
 * would otherwise defeat this check entirely.
 */
export function hasNoResultsMarker(html: string): boolean {
  return NO_RESULT_MARKERS.some((marker) => html.includes(marker));
}

/** url -> the first barcode it was seen for. Shared across a whole fetch run (see iranian-auto-approve.ts). */
export type SeenUrls = Map<string, string>;

/**
 * Records `(url, barcode)` and reports whether `url` was already recorded
 * for a *different* barcode — the same exact image URL turning up for two
 * unrelated products is a strong banner/placeholder signal, not a real
 * product photo (port of the filter used in docs/kalapix/
 * PILOT_ORIGIN_AGNOSTIC_REPORT.md to compute the real hit-rate).
 */
export function isDuplicateAcrossBarcodes(seen: SeenUrls, url: string, barcode: string): boolean {
  const priorBarcode = seen.get(url);
  if (priorBarcode === undefined) {
    seen.set(url, barcode);
    return false;
  }
  return priorBarcode !== barcode;
}

export function isValidImg(url: string): boolean {
  const u = url.toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp', '.jfif'].some((ext) => u.includes(ext))) return false;
  if (IMG_BLACKLIST.some((bad) => u.includes(bad))) return false;
  const m = u.match(/-(\d+)x(\d+)\./);
  if (m) {
    const w = Number(m[1]);
    const h = Number(m[2]);
    if (w < 200 || h < 200) return false;
  }
  return true;
}

/** Converts a WordPress thumbnail URL (`-300x300.jpg`) to its full-size original. */
export function getBestSizeUrl(url: string): string {
  return url.replace(/-\d+x\d+(\.\w+)$/, '$1');
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Port of `_extract_wc_images` — extracts product image(s) from a WooCommerce search/product page. */
export function extractWcImages(html: string, domain: string, barcode = ''): ImageResult[] {
  if (barcode && !html.includes(barcode)) return [];

  const results: ImageResult[] = [];
  const seen = new Set<string>();
  const d = escapeRegExp(domain);

  const distinctProductLinks = new Set(
    [...html.matchAll(new RegExp(`href="(https?://${d}/product/[^"]+)"`, 'g'))].map((m) => m[1]),
  );
  const isProductPage =
    distinctProductLinks.size <= 1 &&
    (html.includes('single-product') || html.includes('product_type') || html.includes('woocommerce-product-gallery'));

  const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/);
  const canonicalUrl = canonicalMatch ? canonicalMatch[1] : `https://${domain}`;

  if (isProductPage) {
    const ogRe = new RegExp(
      `<meta\\s+property="og:image"\\s+content="(https://${d}/wp-content/uploads/\\d{4}/\\d{2}/[^"]+\\.(?:jpg|jpeg|png|webp))[^"]*"`,
      'i',
    );
    const ogMatch = html.match(ogRe);
    if (ogMatch && isValidImg(ogMatch[1])) {
      const fullUrl = getBestSizeUrl(ogMatch[1]);
      if (!seen.has(fullUrl)) {
        seen.add(fullUrl);
        results.push({ url: fullUrl, productUrl: canonicalUrl, source: domain });
      }
    }

    if (results.length === 0) {
      const galleryRe = new RegExp(
        `data-large_image="(https://${d}/wp-content/uploads/\\d{4}/\\d{2}/[^"]+\\.(?:jpg|jpeg|png|webp))"`,
        'g',
      );
      for (const m of [...html.matchAll(galleryRe)].slice(0, 5)) {
        const imgUrl = m[1];
        if (isValidImg(imgUrl)) {
          const fullUrl = getBestSizeUrl(imgUrl);
          if (!seen.has(fullUrl)) {
            seen.add(fullUrl);
            results.push({ url: fullUrl, productUrl: canonicalUrl, source: domain });
          }
        }
      }
    }

    if (results.length === 0) {
      const galleryContainer = html.match(/woocommerce-product-gallery[^>]*>([\s\S]{0,4000})/);
      if (galleryContainer) {
        const scopedHtml = galleryContainer[1];
        const imgRe = new RegExp(
          `(?:src|data-src|data-lazy-src)="(https://${d}/wp-content/uploads/\\d{4}/\\d{2}/[^"]+\\.(?:jpg|jpeg|png|webp))[^"]*"`,
          'g',
        );
        for (const m of [...scopedHtml.matchAll(imgRe)].slice(0, 5)) {
          const imgUrl = m[1];
          if (isValidImg(imgUrl)) {
            const fullUrl = getBestSizeUrl(imgUrl);
            if (!seen.has(fullUrl)) {
              seen.add(fullUrl);
              results.push({ url: fullUrl, productUrl: canonicalUrl, source: domain });
            }
          }
        }
      }
    }

    return results;
  }

  const prodLinks = [...new Set([...html.matchAll(new RegExp(`href="(https://${d}/product/[^"]+)"`, 'g'))].map((m) => m[1]))];

  for (const link of prodLinks.slice(0, 20)) {
    const idx = html.indexOf(`href="${link}"`);
    if (idx < 0) continue;
    const section = html.slice(idx, idx + 1000);
    const imgRe = new RegExp(
      `(?:src|data-src|data-lazy-src)="(https://${d}/wp-content/uploads/\\d{4}/\\d{2}/[^"]+\\.(?:jpg|jpeg|png|webp))[^"]*"`,
    );
    const imgMatch = section.match(imgRe);
    if (!imgMatch) continue;
    const imgUrl = imgMatch[1];
    if (!isValidImg(imgUrl)) continue;
    const fullUrl = getBestSizeUrl(imgUrl);
    if (!seen.has(fullUrl)) {
      seen.add(fullUrl);
      results.push({ url: fullUrl, productUrl: link, source: domain });
    }
  }

  if (prodLinks.length > 1) {
    for (const r of results) r.ambiguous = true;
  }

  return results;
}

/** Port of `_extract_php_images` — extracts images from a custom-PHP storefront's search page. */
export function extractPhpImages(html: string, domain: string, barcode = '', imageDir = 'Opitures'): ImageResult[] {
  if (barcode && !html.includes(barcode)) return [];

  const results: ImageResult[] = [];
  const seen = new Set<string>();
  const d = escapeRegExp(domain);
  const dir = escapeRegExp(imageDir);

  const imgRe = new RegExp(`(https?://${d}/${dir}/[^"'<>\\s]+\\.(?:jpg|jpeg|png|webp|jfif))`, 'g');
  for (const m of html.matchAll(imgRe)) {
    const url = m[1];
    if (seen.has(url) || !isValidImg(url)) continue;
    seen.add(url);

    const start = Math.max(0, (m.index ?? 0) - 400);
    const context = html.slice(start, (m.index ?? 0) + m[0].length + 400);
    const prodLinkMatch = context.match(
      new RegExp(`href="(https?://${d}/(?:index\\.php\\?p=product|product/)[^"]+)"`),
    );
    results.push({ url, productUrl: prodLinkMatch ? prodLinkMatch[1] : '', source: domain });
  }

  if (results.length > 0) {
    const distinctProducts = new Set(results.map((r) => r.productUrl).filter(Boolean));
    if (distinctProducts.size > 1 || (results.length > 1 && distinctProducts.size === 0)) {
      for (const r of results) r.ambiguous = true;
    }
    return results.slice(0, 10);
  }

  return [];
}
