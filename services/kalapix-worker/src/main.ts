import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Job, Queue, Worker } from 'bullmq';
import { buildRedisConnection, createQueue, registerRepeatable } from '@atlas/jobs';
import { closeBrowser } from '@atlas/scraper';
import { fanOutSiteSync } from './sync/sync-site';
import { syncStoreProduct } from './sync/sync-product';
import { preCheckSite } from './sync/pre-check-site';
import { processExcel } from './ingest/process-excel';
import { runMatcher } from './ingest/matcher';
import { optimizeImageById } from './ingest/optimize';
import { detectDuplicates } from './ingest/deduplicate';
import { fetchCandidatesForBarcode } from './dispatcher/dispatcher';
import { fetchForBarcode, searchAndMatch, bulkCacheWcPrices, syncSnappProducts, fetchMissingSnappImages } from './fetchers/snapp';
import { runImageFetchForSite, runWecoboxBulkApproval } from './fetchers/image-fetch-site';
import { categorizeSiteProducts } from './taxonomy/categorization';
import { importWecoboxTaxonomy } from './taxonomy/import-wecobox-taxonomy';
import { syncCategoryTreeToWc, mapSiteCategories } from './taxonomy/wc-taxonomy-sync';
import { fetchWpProductIds } from './sync/fetch-wp-product-ids';
import { prisma } from './prisma';

const envCandidates = [
  resolve(process.cwd(), '.env'),
  resolve(__dirname, '..', '.env'),
  resolve(__dirname, '..', '..', '.env'),
  resolve(__dirname, '..', '..', '..', '.env'),
];

for (const p of envCandidates) {
  if (existsSync(p)) config({ path: p, override: false });
}

const QUEUE_PREFIX = process.env['QUEUE_PREFIX'] ?? 'kalapix';
const QUEUE_NAMES = ['ingest', 'optimize', 'fetch', 'snapp', 'sync'] as const;
const SYNC_CONCURRENCY = Number(process.env['SYNC_QUEUE_CONCURRENCY'] ?? 2);

function log(context: string, message: string, extra: Record<string, unknown> = {}) {
  process.stdout.write(
    JSON.stringify({ timestamp: new Date().toISOString(), level: 'log', context, message, ...extra }) + '\n',
  );
}

function logError(context: string, message: string, extra: Record<string, unknown> = {}) {
  process.stderr.write(
    JSON.stringify({ timestamp: new Date().toISOString(), level: 'error', context, message, ...extra }) + '\n',
  );
}

const connection = buildRedisConnection();
const workers: Worker[] = [];
const queues: Queue[] = [];

// The sync queue's own Queue handle — the 'sync-site' job uses it to fan
// out one 'sync-product' job per store_product that needs syncing.
const syncQueue = createQueue({ name: 'sync', prefix: QUEUE_PREFIX });
queues.push(syncQueue);

/**
 * صف kalapix:ingest — جایگزین scan/ingest/process/match پایتون. 'process-excel'
 * یک اکسل کاتالوگ را پردازش می‌کند (پورت excel_processor.py)؛ 'match' موتور
 * تطبیق را روی کل دیتابیس اجرا می‌کند (پورت matcher.py). اسکن دایرکتوری محلی
 * (scan/scan-folder) اینجا صف نمی‌شود چون به مسیر هاست نیاز دارد که این
 * کانتینر mount نمی‌کند — به‌جایش اسکریپت host-side در services/kalapix-api/scripts.
 */
async function processIngestJob(job: Job): Promise<unknown> {
  if (job.name === 'process-excel') {
    const { fileBase64, versionId, defaultCategory } = job.data as {
      fileBase64: string;
      versionId: string;
      defaultCategory: string;
    };
    return processExcel(Buffer.from(fileBase64, 'base64'), versionId, defaultCategory);
  }
  if (job.name === 'match') {
    return runMatcher();
  }
  throw new Error(`Unknown job name for ingest queue: ${job.name}`);
}

/**
 * صف kalapix:optimize — جایگزین optimize/deduplicate پایتون. 'optimize-image'
 * یک تصویر را از MinIO دانلود، ریسایز/WebP/thumbnail تولید و دوباره آپلود
 * می‌کند (پورت optimizer.py)؛ 'detect-duplicates' تصاویر/بارکدهای تکراری را
 * روی کل دیتابیس شناسایی می‌کند (پورت deduplicator.py).
 */
async function processOptimizeJob(job: Job): Promise<unknown> {
  if (job.name === 'optimize-image') {
    const { imageId } = job.data as { imageId: number };
    return optimizeImageById(imageId);
  }
  if (job.name === 'detect-duplicates') {
    return detectDuplicates();
  }
  throw new Error(`Unknown job name for optimize queue: ${job.name}`);
}

async function processSyncJob(job: Job): Promise<unknown> {
  if (job.name === 'sync-site') {
    const { siteId, slot, storeProductIds } = job.data as {
      siteId: number;
      slot?: number;
      storeProductIds?: number[];
    };
    const result = await fanOutSiteSync(syncQueue, siteId, slot ?? 1, storeProductIds);
    log('Worker:sync', 'site sync fanned out', { jobId: job.id, siteId, ...result });
    return result;
  }
  if (job.name === 'sync-product') {
    const { siteId, storeProductId, slot } = job.data as {
      siteId: number;
      storeProductId: number;
      slot?: number;
    };
    const ok = await syncStoreProduct(siteId, storeProductId, slot ?? 1);
    return { ok };
  }
  if (job.name === 'pre-check') {
    const { siteId } = job.data as { siteId: number };
    const result = await preCheckSite(siteId);
    log('Worker:sync', 'pre-check complete', { jobId: job.id, siteId, ...result });
    return result;
  }
  if (job.name === 'fetch-wp-ids') {
    // Port of site_manager.py's fetch_wp_product_ids trigger — read-only
    // against WooCommerce, writes only local store_products.wpProductId.
    const { siteId } = job.data as { siteId: number };
    const result = await fetchWpProductIds(siteId);
    log('Worker:sync', 'fetch-wp-ids complete', { jobId: job.id, siteId, ...result });
    return result;
  }
  if (job.name === 'categorize-products') {
    // Port of the on-demand categorization trigger (product_categorizer.py's
    // categorize_site_products) — see taxonomy/categorization.ts. WRITES
    // live product categories to WooCommerce; only enqueued when the API
    // endpoint that starts it is called with explicit user go-ahead.
    const { siteId, limit } = job.data as { siteId: number; limit?: number };
    const result = await categorizeSiteProducts(siteId, limit ?? 0);
    log('Worker:sync', 'categorization complete', { jobId: job.id, siteId, ...result });
    return result;
  }
  if (job.name === 'map-site-categories') {
    // Port of category_tree.py's map_site_categories — read-only against
    // WooCommerce, writes only local taxonomy_maps.
    const { siteId, categoryMap } = job.data as { siteId: number; categoryMap?: Record<string, string> };
    const result = await mapSiteCategories(siteId, categoryMap);
    log('Worker:sync', 'map-site-categories complete', { jobId: job.id, siteId, ...result });
    return result;
  }
  if (job.name === 'sync-category-tree-to-wc') {
    // Port of category_tree.py's sync_category_tree_to_wc. ⚠️ WRITES new
    // product categories to the real WooCommerce store — only enqueued
    // with explicit user go-ahead for that specific run.
    const { siteId } = job.data as { siteId: number };
    const result = await syncCategoryTreeToWc(siteId);
    log('Worker:sync', 'sync-category-tree-to-wc complete', { jobId: job.id, siteId, ...result });
    return result;
  }
  throw new Error(`Unknown job name for sync queue: ${job.name}`);
}

/**
 * صف kalapix:fetch — جایگزین run_image_fetch/image_fetch_watcher.py.
 * 'fetch-barcode' جستجوی چند-کاندیدا (پورت GoogleImageFetcher.fetch_for_barcode)
 * را اجرا و در image_candidates ذخیره می‌کند — تایید نهایی همان endpointهای
 * فاز ۴ (approve/reject) است.
 */
async function processFetchJob(job: Job): Promise<unknown> {
  if (job.name === 'fetch-barcode') {
    const { barcode, productName } = job.data as { barcode: string; productName?: string };
    return fetchCandidatesForBarcode(barcode, productName ?? '');
  }
  if (job.name === 'fetch-missing-images') {
    // Fan-out — port of fetch_missing_images()'s product-selection query,
    // replacing its inline download loop with one 'fetch-barcode' job per
    // barcode (same fan-out shape as sync-site → sync-product).
    const rows = await prisma.storeProduct.findMany({
      where: { barcode: { not: '' } },
      select: { barcode: true, name: true },
      distinct: ['barcode'],
    });
    const withoutImage: { barcode: string; name: string }[] = [];
    for (const row of rows) {
      if (row.barcode.length < 8) continue;
      const hasVerifiedImage = await prisma.image.findFirst({
        where: { barcode: row.barcode, verified: true, isDuplicate: false, source: { in: ['local', 'google', 'snapp'] } },
      });
      if (!hasVerifiedImage) withoutImage.push(row);
    }
    for (const row of withoutImage) {
      await fetchQueue.add('fetch-barcode', { barcode: row.barcode, productName: row.name }, { jobId: `fetch-barcode-${row.barcode}` });
    }
    return { queued: withoutImage.length };
  }
  if (job.name === 'fetch-missing-for-site') {
    // Port of the on-demand `POST /api/sync/{id}/image-fetch` trigger
    // (dashboard/api.py) — site-scoped version of 'fetch-missing-images'
    // above, with force/iranianOnly/maxProducts support. See
    // fetchers/image-fetch-site.ts for the product-selection queries.
    const { siteId, maxProducts, force, iranianOnly } = job.data as {
      siteId: number;
      maxProducts?: number;
      force?: boolean;
      iranianOnly?: boolean;
    };
    const result = await runImageFetchForSite(fetchQueue, siteId, { maxProducts, force, iranianOnly });
    log('Worker:fetch', 'site image-fetch complete', { jobId: job.id, siteId, ...result });
    return result;
  }
  if (job.name === 'wecobox-bulk-approve') {
    // Port of the on-demand `POST /api/sync/{id}/wecobox-bulk-approval`
    // trigger — see fetchers/image-fetch-site.ts's runWecoboxBulkApproval.
    const { siteId, limit } = job.data as { siteId: number; limit?: number };
    const result = await runWecoboxBulkApproval(siteId, limit ?? 0);
    log('Worker:fetch', 'wecobox bulk approval complete', { jobId: job.id, siteId, ...result });
    return result;
  }
  if (job.name === 'import-wecobox-taxonomy') {
    // Port of category_tree.py's import_wecobox_taxonomy — reads
    // wecobox.com's own sitemap (a third-party site, not a customer
    // store), writes only our own taxonomy_terms. Not site-scoped.
    const result = await importWecoboxTaxonomy();
    log('Worker:fetch', 'import-wecobox-taxonomy complete', { jobId: job.id, ...result });
    return result;
  }
  throw new Error(`Unknown job name for fetch queue: ${job.name}`);
}

/**
 * صف kalapix:snapp — جایگزین run_snapp_fetch/run_wecobox_bulk_approval.
 * پورت snapp_fetcher.py (بخش fetch/scrape/price-sync — process_search_json
 * و confirm_and_download در services/kalapix-api هستند، طبق ROADMAP فاز ۷).
 */
async function processSnappJob(job: Job): Promise<unknown> {
  if (job.name === 'fetch-for-barcode') {
    const { barcode, snappProductId } = job.data as { barcode: string; snappProductId?: number };
    return fetchForBarcode(barcode, snappProductId);
  }
  if (job.name === 'search-and-match') {
    const { wcName, wcPrice, lat, long } = job.data as { wcName: string; wcPrice: number; lat?: string; long?: string };
    return searchAndMatch(wcName, wcPrice, lat, long);
  }
  if (job.name === 'bulk-cache-prices') {
    const { siteId, limit } = job.data as { siteId: number; limit?: number };
    return bulkCacheWcPrices(siteId, limit ?? 500);
  }
  if (job.name === 'sync-snapp-products') {
    const { siteId } = job.data as { siteId: number };
    return syncSnappProducts(siteId);
  }
  if (job.name === 'fetch-missing-for-site') {
    // Port of the on-demand `POST /api/sync/{id}/snapp-fetch` trigger —
    // site-scoped name+price bulk match, see fetchers/snapp.ts's
    // fetchMissingSnappImages (port of snapp_fetcher.fetch_missing_images).
    const { siteId, limit } = job.data as { siteId: number; limit?: number };
    const result = await fetchMissingSnappImages(siteId, { limit: limit ?? 0 });
    log('Worker:snapp', 'site snapp-fetch complete', { jobId: job.id, siteId, ...result });
    return result;
  }
  if (job.name === 'sync-snapp-products-all-sites') {
    // Fan-out for the repeatable watcher — one 'sync-snapp-products' job per active site.
    const sites = await prisma.site.findMany({ where: { active: true }, select: { id: true } });
    for (const site of sites) {
      await snappQueueForRepeat.add('sync-snapp-products', { siteId: site.id }, { jobId: `sync-snapp-products-${site.id}` });
    }
    return { queued: sites.length };
  }
  throw new Error(`Unknown job name for snapp queue: ${job.name}`);
}

const JOB_PROCESSORS: Partial<Record<(typeof QUEUE_NAMES)[number], (job: Job) => Promise<unknown>>> = {
  sync: processSyncJob,
  ingest: processIngestJob,
  optimize: processOptimizeJob,
  fetch: processFetchJob,
  snapp: processSnappJob,
};

for (const name of QUEUE_NAMES) {
  const worker = new Worker(
    name,
    JOB_PROCESSORS[name] ??
      (async (job) => {
        log(`Worker:${name}`, 'job received', { jobId: job.id, jobName: job.name });
      }),
    { connection, prefix: QUEUE_PREFIX, concurrency: name === 'sync' ? SYNC_CONCURRENCY : 1 },
  );

  worker.on('failed', (job, err) => {
    logError(`Worker:${name}`, err.message, { jobId: job?.id, jobName: job?.name });
  });

  workers.push(worker);
  log('KalaPix Worker', `Worker listening on ${QUEUE_PREFIX}:${name}`);
}

// جایگزین image_fetch_watcher.py / wecobox_bulk_watcher.py — این دو Queue
// handle همیشه ساخته می‌شوند (فقط یک شیء BullMQ، بدون I/O) چون
// processFetchJob/processSnappJob برای fan-out به آن‌ها نیاز دارند؛ فقط
// *ثبت خودکار* repeatable job پایین‌تر گیت می‌شود.
const fetchQueue = createQueue({ name: 'fetch', prefix: QUEUE_PREFIX });
const snappQueueForRepeat = createQueue({ name: 'snapp', prefix: QUEUE_PREFIX });
queues.push(fetchQueue, snappQueueForRepeat);

// ⚠️ SAFETY GATE — both repeatable jobs below trigger real live external
// action (fetch-missing-images hits real third-party sites at volume;
// sync-snapp-products-all-sites writes directly to a live production
// WooCommerce store) — exactly the class of action that needs explicit
// go-ahead per the migration's guardrails, not just "worker boots". They
// are OFF unless ENABLE_KALAPIX_WATCHERS=true is explicitly set — it is
// NOT set in docker-compose.dev.yml and must not be enabled without
// explicit coordination/permission.
if (process.env['ENABLE_KALAPIX_WATCHERS'] === 'true') {
  const FETCH_WATCHER_INTERVAL_MS = Number(process.env['FETCH_WATCHER_INTERVAL_MS'] ?? 15 * 60_000);
  const SNAPP_WATCHER_INTERVAL_MS = Number(process.env['SNAPP_WATCHER_INTERVAL_MS'] ?? 15 * 60_000);

  Promise.all([
    registerRepeatable(fetchQueue, {
      schedulerId: 'image-fetch-watcher',
      jobName: 'fetch-missing-images',
      everyMs: FETCH_WATCHER_INTERVAL_MS,
    }),
    registerRepeatable(snappQueueForRepeat, {
      schedulerId: 'wecobox-bulk-watcher',
      jobName: 'sync-snapp-products-all-sites',
      everyMs: SNAPP_WATCHER_INTERVAL_MS,
    }),
  ]).catch((err) => logError('KalaPix Worker', 'failed to register repeatable jobs', { error: String(err) }));
} else {
  log('KalaPix Worker', 'repeatable watchers disabled (ENABLE_KALAPIX_WATCHERS!=true) — live external action needs explicit go-ahead first');
}

async function shutdown() {
  for (const w of workers) await w.close();
  for (const q of queues) await q.close();
  await closeBrowser();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
