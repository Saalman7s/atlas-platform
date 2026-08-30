import { WooCommerceClient } from '@atlas/woocommerce';
import { prisma } from '../prisma';
import { decryptSiteCredentials } from './site-credentials';

export type FetchWpProductIdsResult = { matched: number; notFound: number };

/**
 * Port of `site_manager.py`'s `fetch_wp_product_ids` — matches every
 * store_product's SKU against the live WooCommerce catalog and records
 * the resulting `wpProductId` locally. Read-only against WooCommerce
 * (`getAllProducts`); the only write is to our own `store_products` table.
 *
 * This must run after every store-Excel import for the newly-added rows
 * to become sync/categorize-eligible (`wpProductId > 0` is the gate both
 * `preCheckSite` and `categorizeSiteProducts` filter on) — Python's
 * `run_sku_bridge` always chained this right after `import_store_excel`;
 * this port keeps it as its own explicit trigger instead (matching this
 * migration's pattern of one trigger per concern — see `sites.controller.ts`'s
 * `image-fetch`/`snapp-fetch`/`categorize-products`), so an operator can
 * re-run it independently after editing WooCommerce directly too.
 */
export async function fetchWpProductIds(siteId: number): Promise<FetchWpProductIdsResult> {
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error(`سایت با id=${siteId} پیدا نشد`);
  if (!site.wcKey) throw new Error('WooCommerce credentials ندارد');

  const creds = decryptSiteCredentials(site);
  const wc = new WooCommerceClient({ wpUrl: creds.wpUrl, wcKey: creds.wcKey, wcSecret: creds.wcSecret });

  const storeProducts = await prisma.storeProduct.findMany({
    where: { siteId },
    select: { id: true, sku: true },
  });

  const allWcProducts = await wc.getAllProducts(100);
  const skuToId = new Map<string, number>();
  for (const p of allWcProducts) {
    if (p.sku) skuToId.set(String(p.sku), p.id);
  }

  let matched = 0;
  let notFound = 0;
  for (const sp of storeProducts) {
    const wpId = skuToId.get(String(sp.sku));
    if (wpId) {
      await prisma.storeProduct.update({ where: { id: sp.id }, data: { wpProductId: wpId } });
      matched++;
    } else {
      notFound++;
    }
  }

  await prisma.operationLog.create({
    data: { action: 'fetch_wp_ids', target: `site=${siteId}`, status: 'ok', details: JSON.stringify({ matched, notFound }), siteId },
  });

  return { matched, notFound };
}
