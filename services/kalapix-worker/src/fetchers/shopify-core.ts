/**
 * Pure parsing helpers for Shopify's public, unauthenticated storefront
 * JSON endpoints (docs/kalapix/IMAGE_COVERAGE_STRATEGY.md §۵-ب). No network
 * calls — see shopify.ts for the HTTP orchestration that calls these.
 */
import { isValidImg, type ImageResult } from './iranian-core';

export type ShopifyVariant = {
  id?: number;
  barcode?: string | null;
};

export type ShopifyImage = {
  src?: string;
};

export type ShopifyProduct = {
  handle?: string;
  /** عنوان محصول در فروشگاه — برای اعتبارسنجی نام در ایندکس کاتالوگ. */
  title?: string;
  images?: ShopifyImage[];
  variants?: ShopifyVariant[];
};

export type ShopifyProductsResponse = {
  products?: ShopifyProduct[];
};

/** دقیقاً همان تطبیق دقیقِ `sku`ی `searchWcStoreApi` — اینجا روی `barcode` در `variants[]`. */
export function findProductByBarcode(products: ShopifyProduct[], barcode: string): ShopifyProduct | null {
  for (const product of products) {
    const hasMatch = (product.variants ?? []).some((v) => String(v.barcode ?? '') === String(barcode));
    if (hasMatch) return product;
  }
  return null;
}

export function extractShopifyImages(product: ShopifyProduct, domain: string): ImageResult[] {
  const results: ImageResult[] = [];
  const seen = new Set<string>();
  const productUrl = product.handle ? `https://${domain}/products/${product.handle}` : `https://${domain}`;
  for (const img of product.images ?? []) {
    if (img.src && isValidImg(img.src) && !seen.has(img.src)) {
      seen.add(img.src);
      results.push({ url: img.src, productUrl, source: domain });
    }
  }
  return results;
}
