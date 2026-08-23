import { WooCommerceClient } from '@atlas/woocommerce';
import { prisma } from '../prisma';
import { decryptSiteCredentials } from './site-credentials';

export type PreCheckResult = {
  wcTotal: number;
  hasImage: number;
  needSync: number;
  notInDb: number;
  notInWc: number;
  pages: number;
};

/**
 * Port of sync_engine.py's `pre_check_wc_images()` — reconciles our
 * sync_status rows against what WooCommerce actually has: a product with
 * images on the WC side is marked 'has_image' (skip in sync), one without
 * is marked 'pending' (sync candidate), and — since this always runs as a
 * full scan (no page-range params, matching how the API enqueues it) — any
 * store_product never seen in WC is marked 'not_in_wc'.
 */
export async function preCheckSite(siteId: number, perPage = 100): Promise<PreCheckResult> {
  const site = await prisma.site.findUnique({ where: { id: siteId } });
  if (!site) throw new Error(`سایت با id=${siteId} پیدا نشد`);

  const creds = decryptSiteCredentials(site);
  const wc = new WooCommerceClient(creds);

  const storeProducts = await prisma.storeProduct.findMany({ where: { siteId } });
  const bySku = new Map(storeProducts.map((sp) => [sp.sku.trim(), sp]));

  let wcTotal = 0;
  let hasImage = 0;
  let needSync = 0;
  let notInDb = 0;
  let pages = 0;
  const foundIds = new Set<number>();

  for (let page = 1; ; page++) {
    let batch;
    try {
      batch = await wc.getProducts(perPage, page);
    } catch {
      break; // matches Python's give-up-after-retries-then-stop-paging behavior
    }
    if (!batch.length) break;
    pages++;
    wcTotal += batch.length;

    for (const wcProduct of batch) {
      const sku = (wcProduct.sku ?? '').trim();
      const sp = sku ? bySku.get(sku) : undefined;
      if (!sp) {
        notInDb++;
        continue;
      }
      foundIds.add(sp.id);

      if (wcProduct.images && wcProduct.images.length > 0) {
        hasImage++;
        await prisma.syncStatus.upsert({
          where: { siteId_storeProductId_slot: { siteId, storeProductId: sp.id, slot: 1 } },
          create: { siteId, storeProductId: sp.id, slot: 1, status: 'has_image', errorMessage: 'تصویر از قبل در ووکامرس موجود است' },
          update: { status: 'has_image', errorMessage: 'تصویر از قبل در ووکامرس موجود است' },
        });
      } else {
        needSync++;
        await prisma.syncStatus.upsert({
          where: { siteId_storeProductId_slot: { siteId, storeProductId: sp.id, slot: 1 } },
          create: { siteId, storeProductId: sp.id, slot: 1, status: 'pending', errorMessage: '' },
          update: { status: 'pending', errorMessage: '' },
        });
      }
    }

    if (batch.length < perPage) break;
  }

  let notInWc = 0;
  for (const sp of storeProducts) {
    if (foundIds.has(sp.id)) continue;
    notInWc++;
    await prisma.syncStatus.upsert({
      where: { siteId_storeProductId_slot: { siteId, storeProductId: sp.id, slot: 1 } },
      create: { siteId, storeProductId: sp.id, slot: 1, status: 'not_in_wc', errorMessage: 'محصول در ووکامرس ثبت نشده (موجودی ندارد)' },
      update: { status: 'not_in_wc', errorMessage: 'محصول در ووکامرس ثبت نشده (موجودی ندارد)' },
    });
  }

  await prisma.site.update({
    where: { id: siteId },
    data: { wcProductCount: wcTotal, wcNoBarcode: notInDb },
  });
  await prisma.operationLog.create({
    data: {
      action: 'pre_check_wc_images',
      target: `site=${siteId}`,
      status: 'ok',
      details: `wc_total=${wcTotal} has_image=${hasImage} need_sync=${needSync} not_in_db=${notInDb} not_in_wc=${notInWc} pages=${pages}`,
      siteId,
    },
  });

  return { wcTotal, hasImage, needSync, notInDb, notInWc, pages };
}
