import { withRetry } from '@atlas/scraper';
import { WooCommerceClient } from '@atlas/woocommerce';
import { prisma } from '../prisma';
import { decryptSiteCredentials } from '../sync/site-credentials';
import { fetchWcStoreApiProduct } from '../fetchers/iranian';
import { SOURCE_SITES, resolveCategoryPath, type SourceSiteConfig } from './categorization-core';

export type ResolvedCategory = {
  categoryPath: string;
  rawCategory: string;
  rawName: string;
  brand: string;
  imageUrl: string;
  productUrl: string;
};

/**
 * Resolves one barcode's category by trying `SOURCE_SITES` in priority
 * order, stopping at the first source with a mappable category — port of
 * `product_categorizer.py`'s `resolve_barcode`/`lookup_source`. Every
 * source actually queried (even ones without a mappable category) gets a
 * `ProductSource` row, matching Python's "log provenance regardless"
 * behavior — later re-runs can then judge coverage improvements or feed
 * the image-fetch flow from `imageUrl` without re-querying.
 */
export async function resolveBarcodeCategory(
  barcode: string,
  sites: SourceSiteConfig[] = SOURCE_SITES,
): Promise<{ result: ResolvedCategory; sourceName: string } | null> {
  for (const site of sites) {
    const cached = await prisma.productSource.findUnique({ where: { barcode_site: { barcode, site: site.name } } });
    if (cached) {
      if (cached.categoryPath) {
        return {
          result: {
            categoryPath: cached.categoryPath,
            rawCategory: cached.rawCategory,
            rawName: cached.rawName,
            brand: cached.brand,
            imageUrl: cached.imageUrl,
            productUrl: cached.productUrl,
          },
          sourceName: site.name,
        };
      }
      continue; // already checked, no mappable category — try the next source
    }

    const product = await fetchWcStoreApiProduct(site.domain, barcode);
    if (!product) continue;

    const { categoryPath, rawCategory } = resolveCategoryPath(site, product.categories);
    const result: ResolvedCategory = {
      categoryPath,
      rawCategory,
      rawName: product.name,
      brand: product.brands[0]?.name ?? '',
      imageUrl: product.images[0]?.src ?? '',
      productUrl: product.permalink,
    };

    await prisma.productSource.upsert({
      where: { barcode_site: { barcode, site: site.name } },
      create: { barcode, site: site.name, ...result },
      update: result,
    });

    if (categoryPath) return { result, sourceName: site.name };
    // this source had the barcode but no mappable category — try the next one
  }
  return null;
}

export type CategorizeSiteResult = {
  checked: number;
  sourceMatched: number;
  categorized: number;
  noCategoryData: number;
  noWcMap: number;
  failed: number;
  bySource: Record<string, number>;
};

/**
 * Port of `product_categorizer.py`'s `categorize_site_products` — for a
 * site's WC-published products (`wpProductId > 0`), resolves each
 * barcode's category and writes it to the live WooCommerce product.
 *
 * ⚠️ This WRITES to the real WooCommerce store (`setProductCategory` per
 * matched product) — same class of action as `sync_category_tree_to_wc`.
 * Do not call this against a real site without explicit user go-ahead;
 * wiring it into an API endpoint does not imply permission to invoke it.
 */
export async function categorizeSiteProducts(siteId: number, limit = 0): Promise<CategorizeSiteResult> {
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error(`سایت با id=${siteId} پیدا نشد`);

  const creds = decryptSiteCredentials(site);
  const wc = new WooCommerceClient({ wpUrl: creds.wpUrl, wcKey: creds.wcKey, wcSecret: creds.wcSecret });

  const rows = await prisma.storeProduct.findMany({
    where: { siteId, wpProductId: { gt: 0 } },
    select: { id: true, barcode: true, name: true, wpProductId: true },
    orderBy: { id: 'asc' },
    ...(limit > 0 ? { take: limit } : {}),
  });

  const taxonomyMaps = await prisma.taxonomyMap.findMany({
    where: { siteId, kind: 'category' },
    select: { wcTermId: true, taxonomyTerm: { select: { fullPath: true } } },
  });
  const pathToWcCategoryId = new Map(taxonomyMaps.map((m) => [m.taxonomyTerm.fullPath, m.wcTermId]));

  const stats: CategorizeSiteResult = {
    checked: 0,
    sourceMatched: 0,
    categorized: 0,
    noCategoryData: 0,
    noWcMap: 0,
    failed: 0,
    bySource: {},
  };

  for (const row of rows) {
    stats.checked++;
    const resolved = await resolveBarcodeCategory(row.barcode);
    if (!resolved) {
      stats.noCategoryData++;
      continue;
    }
    stats.sourceMatched++;
    stats.bySource[resolved.sourceName] = (stats.bySource[resolved.sourceName] ?? 0) + 1;

    const wcCategoryId = pathToWcCategoryId.get(resolved.result.categoryPath);
    if (!wcCategoryId) {
      stats.noWcMap++;
      continue;
    }

    try {
      await withRetry(() => wc.setProductCategory(row.wpProductId, wcCategoryId), {
        attempts: 5,
        delayMs: 5000,
        backoffFactor: 2,
      });
      stats.categorized++;
    } catch {
      stats.failed++;
    }
  }

  return stats;
}
