import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { WooCommerceClient, WordPressClient } from '@atlas/woocommerce';
import { PrismaService } from '../prisma/prisma.service';
import { QueuesService } from '../queues/queues.service';
import { QUEUE_SYNC, QUEUE_FETCH, QUEUE_SNAPP } from '../queues/queues.constants';
import { CreateSiteDto } from './dto/create-site.dto';
import { UpdateSiteDto } from './dto/update-site.dto';
import { TestConnectionDto } from './dto/test-connection.dto';
import { ImageFetchDto } from './dto/image-fetch.dto';
import { LimitDto } from './dto/limit-query.dto';
import { SyncSiteDto } from './dto/sync-site.dto';
import { SyncPreviewQueryDto } from './dto/sync-preview-query.dto';
import { decryptSecret, encryptSecret, toSitePublic } from './site-credentials.util';
import { importStoreExcel } from './import-store-excel';

// Mirrors services/kalapix-worker/src/sync/sync-site-core.ts's
// NEEDS_SYNC_STATUSES exactly (kept in sync by hand — kalapix-api and
// kalapix-worker are separate deployable services with no shared
// domain-logic package today, see common/enqueue-sync.ts's own comment on
// the same tradeoff). Used only to preview a fan-out's size before it runs;
// the real fan-out decision still lives in the worker.
const NEEDS_SYNC_STATUSES = new Set(['pending', 'outdated', 'failed', 'timeout']);

const IMAGE_FETCH_JOB_ID = (siteId: number) => `image-fetch-site-${siteId}`;
const SNAPP_FETCH_JOB_ID = (siteId: number) => `snapp-fetch-site-${siteId}`;
const WECOBOX_APPROVE_JOB_ID = (siteId: number) => `wecobox-approve-site-${siteId}`;
const CATEGORIZE_JOB_ID = (siteId: number) => `categorize-products-site-${siteId}`;
const FETCH_WP_IDS_JOB_ID = (siteId: number) => `fetch-wp-ids-site-${siteId}`;
const MAP_CATEGORIES_JOB_ID = (siteId: number) => `map-categories-site-${siteId}`;
const SYNC_CATEGORY_TREE_JOB_ID = (siteId: number) => `sync-category-tree-site-${siteId}`;

type UploadedImageFile = { buffer: Buffer; mimetype: string; originalname: string };

@Injectable()
export class SitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queues: QueuesService,
  ) {}

  async create(dto: CreateSiteDto) {
    let wpUrl = dto.wpUrl.replace(/\/+$/, '');
    if (!/^https?:\/\//.test(wpUrl)) wpUrl = `https://${wpUrl}`;

    const site = await this.prisma.site.create({
      data: {
        name: dto.name,
        domain: dto.domain,
        wpUrl,
        wcKey: dto.wcKey ?? '',
        wcSecret: encryptSecret(dto.wcSecret),
        wpUser: dto.wpUser ?? '',
        wpAppPassword: encryptSecret(dto.wpAppPassword),
        skuSource: dto.skuSource ?? 'code',
      },
    });
    await this.prisma.operationLog.create({
      data: { action: 'site_add', target: site.name, status: 'ok', details: `id=${site.id}`, siteId: site.id },
    });
    return toSitePublic(site);
  }

  async list() {
    const sites = await this.prisma.site.findMany({ orderBy: { id: 'asc' } });
    return sites.map(toSitePublic);
  }

  async findOne(id: number) {
    const site = await this.getSiteOrThrow(id);
    return toSitePublic(site);
  }

  async update(id: number, dto: UpdateSiteDto) {
    await this.getSiteOrThrow(id);
    const site = await this.prisma.site.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.domain !== undefined ? { domain: dto.domain } : {}),
        ...(dto.wpUrl !== undefined ? { wpUrl: dto.wpUrl.replace(/\/+$/, '') } : {}),
        ...(dto.wcKey !== undefined ? { wcKey: dto.wcKey } : {}),
        ...(dto.wcSecret !== undefined ? { wcSecret: encryptSecret(dto.wcSecret) } : {}),
        ...(dto.wpUser !== undefined ? { wpUser: dto.wpUser } : {}),
        ...(dto.wpAppPassword !== undefined ? { wpAppPassword: encryptSecret(dto.wpAppPassword) } : {}),
        ...(dto.skuSource !== undefined ? { skuSource: dto.skuSource } : {}),
      },
    });
    await this.prisma.operationLog.create({
      data: { action: 'site_update', target: site.name, status: 'ok', details: JSON.stringify(dto), siteId: site.id },
    });
    return toSitePublic(site);
  }

  /** Port of site_manager.py's test_connection(). */
  async testConnection(id: number) {
    const site = await this.getSiteOrThrow(id);
    const result = {
      wc: { ok: false, msg: 'تنظیم نشده' },
      wp: { ok: false, msg: 'تنظیم نشده' },
    };

    if (site.wcKey && site.wcSecret) {
      const wc = new WooCommerceClient({
        wpUrl: site.wpUrl,
        wcKey: site.wcKey,
        wcSecret: decryptSecret(site.wcSecret),
      });
      result.wc = await wc.testConnection();
    }

    if (site.wpUser && site.wpAppPassword) {
      const wp = new WordPressClient({
        wpUrl: site.wpUrl,
        wpUser: site.wpUser,
        wpAppPassword: decryptSecret(site.wpAppPassword),
      });
      result.wp = await wp.testConnection();
    }

    await this.prisma.operationLog.create({
      data: {
        action: 'site_test',
        target: site.name,
        status: result.wc.ok || result.wp.ok ? 'ok' : 'fail',
        details: JSON.stringify(result),
        siteId: site.id,
      },
    });
    return result;
  }

  /**
   * Port of `_test_conn_direct` (dashboard/api.py) — tests WC/WP
   * credentials straight from the add-site form fields, before any site
   * row exists yet (distinct from `testConnection(id)` above, which needs
   * a persisted site). Nothing is written to `operation_logs` since there
   * is no site to attribute it to.
   */
  async testConnectionForm(dto: TestConnectionDto) {
    let wpUrl = dto.wpUrl.replace(/\/+$/, '');
    if (!/^https?:\/\//.test(wpUrl)) wpUrl = `https://${wpUrl}`;

    const result = {
      wc: { ok: false, msg: 'تنظیم نشده' },
      wp: { ok: false, msg: 'تنظیم نشده' },
    };

    if (dto.wcKey && dto.wcSecret) {
      const wc = new WooCommerceClient({ wpUrl, wcKey: dto.wcKey, wcSecret: dto.wcSecret });
      result.wc = await wc.testConnection();
    }

    if (dto.wpUser && dto.wpAppPassword) {
      const wp = new WordPressClient({ wpUrl, wpUser: dto.wpUser, wpAppPassword: dto.wpAppPassword });
      result.wp = await wp.testConnection();
    }

    return result;
  }

  /** Port of `GET /api/log/{site_id}` — last N operation-log rows for one site. */
  async getLog(siteId: number, limit = 50) {
    await this.getSiteOrThrow(siteId);
    return this.prisma.operationLog.findMany({
      where: { siteId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Enqueues a site sync — the 'sync-site' job fans out one 'sync-product'
   * job per store_product in services/kalapix-worker
   * (`fanOutSiteSync`/`sync-site.ts`). With no `storeProductIds`, this is
   * the original full-site fan-out (every store_product needing sync,
   * unchanged). With `storeProductIds`, only those exact products are
   * queued — no status filter, no full fan-out — after verifying every id
   * actually belongs to this site.
   */
  async enqueueSiteSync(
    siteId: number,
    dto: SyncSiteDto = {},
  ): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    await this.getSiteOrThrow(siteId);

    if (dto.storeProductIds && dto.storeProductIds.length > 0) {
      const owned = await this.prisma.storeProduct.findMany({
        where: { siteId, id: { in: dto.storeProductIds } },
        select: { id: true },
      });
      const ownedIds = new Set(owned.map((sp) => sp.id));
      const invalid = dto.storeProductIds.filter((id) => !ownedIds.has(id));
      if (invalid.length > 0) {
        throw new BadRequestException(
          `storeProductId نامعتبر برای سایت ${siteId}: ${invalid.join(', ')}`,
        );
      }
    }

    const job = await this.queues.getQueue(QUEUE_SYNC).add(
      'sync-site',
      {
        siteId,
        ...(dto.slot !== undefined ? { slot: dto.slot } : {}),
        ...(dto.storeProductIds && dto.storeProductIds.length > 0
          ? { storeProductIds: dto.storeProductIds }
          : {}),
      },
      { jobId: `sync-site-${siteId}-${Date.now()}` },
    );
    return { ok: true, jobId: job.id, queue: QUEUE_SYNC };
  }

  /**
   * Read-only dry-run for `enqueueSiteSync`'s full-site path (no
   * `storeProductIds`) — how many store_products a real fan-out would
   * queue right now, broken down by their current sync_status, without
   * touching the queue or WooCommerce. Exists because the ۱۴۰۵/۰۶/۲۷ live
   * sync on اکسیژن مارکت enqueued 1,868 jobs from one click with zero
   * warning; the `/sites` sync button now calls this first so the operator
   * sees the number before committing to it.
   */
  async previewSiteSync(
    siteId: number,
    dto: SyncPreviewQueryDto = {},
  ): Promise<{ total: number; toEnqueue: number; skipped: number; byStatus: Record<string, number> }> {
    await this.getSiteOrThrow(siteId);
    const slot = dto.slot ?? 1;

    const total = await this.prisma.storeProduct.count({ where: { siteId } });
    const statusGroups = await this.prisma.syncStatus.groupBy({
      by: ['status'],
      where: { siteId, slot },
      _count: { _all: true },
    });

    const byStatus: Record<string, number> = {};
    let withStatus = 0;
    let toEnqueue = 0;
    for (const g of statusGroups) {
      byStatus[g.status] = g._count._all;
      withStatus += g._count._all;
      if (NEEDS_SYNC_STATUSES.has(g.status)) toEnqueue += g._count._all;
    }
    // No sync_status row yet at all — same as selectStoreProductsToSync's
    // "no status → needs sync" branch.
    toEnqueue += total - withStatus;

    return { total, toEnqueue, skipped: total - toEnqueue, byStatus };
  }

  /** Port of sync_engine.py's detect_outdated() — marks 'uploaded' rows
   * whose image has a newer version than what was synced as 'outdated'. */
  async markOutdated(siteId: number): Promise<{ ok: boolean; marked: number }> {
    await this.getSiteOrThrow(siteId);
    const rows = await this.prisma.$queryRaw<{ id: number }[]>`
      SELECT ss.id
      FROM sync_statuses ss
      JOIN images i ON i.id = ss."imageId"
      WHERE ss."siteId" = ${siteId} AND ss.status = 'uploaded' AND i."imageVersion" > ss."syncedVersion"
    `;
    if (rows.length > 0) {
      await this.prisma.syncStatus.updateMany({
        where: { id: { in: rows.map((r) => r.id) } },
        data: { status: 'outdated' },
      });
    }
    return { ok: true, marked: rows.length };
  }

  /**
   * Port of sync_engine.py's reset_timeout_failures() — adapted to this
   * port's write-time error classification (services/kalapix-worker/src/
   * sync/error-classify.ts), where a transient network failure is recorded
   * as status='timeout' directly rather than as 'failed' with matching text.
   */
  async resetTimeouts(siteId: number): Promise<{ ok: boolean; reset: number }> {
    await this.getSiteOrThrow(siteId);
    const { count } = await this.prisma.syncStatus.updateMany({
      where: { siteId, status: 'timeout' },
      data: { status: 'pending', errorMessage: '' },
    });
    return { ok: true, reset: count };
  }

  /** Enqueues a WooCommerce reconciliation pass — pages through every WC
   * product, so it runs in services/kalapix-worker rather than blocking
   * the API request (port of sync_engine.py's pre_check_wc_images()). */
  async enqueuePreCheck(siteId: number): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues
      .getQueue(QUEUE_SYNC)
      .add('pre-check', { siteId }, { jobId: `pre-check-${siteId}-${Date.now()}` });
    return { ok: true, jobId: job.id, queue: QUEUE_SYNC };
  }

  /**
   * Port of `POST /api/sync/{id}/image-fetch` — enqueues the site-scoped
   * fetch job (see kalapix-worker's `fetch` queue, job name
   * 'fetch-missing-for-site' / `runImageFetchForSite`). Uses a deterministic
   * jobId (no timestamp) so a repeat call while one is still running just
   * returns the same in-flight job instead of double-processing, and so
   * `cancelFetchJobs` below can find it without needing a separate
   * site→job registry.
   */
  async enqueueImageFetch(siteId: number, dto: ImageFetchDto): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues.getQueue(QUEUE_FETCH).add(
      'fetch-missing-for-site',
      { siteId, maxProducts: dto.maxProducts ?? 0, force: dto.force ?? false, iranianOnly: dto.iranianOnly ?? false },
      { jobId: IMAGE_FETCH_JOB_ID(siteId) },
    );
    return { ok: true, jobId: job.id, queue: QUEUE_FETCH };
  }

  /** Port of `POST /api/sync/{id}/snapp-fetch` — see kalapix-worker's `snapp`
   * queue, job name 'fetch-missing-for-site' / `fetchMissingSnappImages`. */
  async enqueueSnappFetch(siteId: number, dto: LimitDto): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues
      .getQueue(QUEUE_SNAPP)
      .add('fetch-missing-for-site', { siteId, limit: dto.limit ?? 0 }, { jobId: SNAPP_FETCH_JOB_ID(siteId) });
    return { ok: true, jobId: job.id, queue: QUEUE_SNAPP };
  }

  /** Port of `POST /api/sync/{id}/wecobox-bulk-approval` — see
   * kalapix-worker's `fetch` queue, job name 'wecobox-bulk-approve' /
   * `runWecoboxBulkApproval`. */
  async enqueueWecoboxBulkApproval(siteId: number, dto: LimitDto): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues
      .getQueue(QUEUE_FETCH)
      .add('wecobox-bulk-approve', { siteId, limit: dto.limit ?? 0 }, { jobId: WECOBOX_APPROVE_JOB_ID(siteId) });
    return { ok: true, jobId: job.id, queue: QUEUE_FETCH };
  }

  /**
   * Port of `site_manager.py`'s `fetch_wp_product_ids` trigger — see
   * kalapix-worker's `sync` queue, job name 'fetch-wp-ids'. Read-only
   * against WooCommerce (matches SKUs against the live catalog); writes
   * only local `store_products.wpProductId`. Should be run after every
   * store-Excel import — new rows stay ineligible for sync/categorization
   * (`wpProductId > 0` is the gate both filter on) until this runs.
   */
  async enqueueFetchWpProductIds(siteId: number): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues
      .getQueue(QUEUE_SYNC)
      .add('fetch-wp-ids', { siteId }, { jobId: FETCH_WP_IDS_JOB_ID(siteId) });
    return { ok: true, jobId: job.id, queue: QUEUE_SYNC };
  }

  /**
   * Port of `product_categorizer.py`'s `categorize_site_products` trigger —
   * see kalapix-worker's `sync` queue, job name 'categorize-products'.
   * ⚠️ WRITES live product categories to WooCommerce (rate-limited,
   * retried) — this must only ever be invoked with the user's explicit
   * go-ahead for that specific run, same as `sync_category_tree_to_wc`
   * would be. Building/exposing this endpoint is not itself permission to
   * call it against a real site.
   */
  async enqueueCategorizeProducts(siteId: number, dto: LimitDto): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues
      .getQueue(QUEUE_SYNC)
      .add('categorize-products', { siteId, limit: dto.limit ?? 0 }, { jobId: CATEGORIZE_JOB_ID(siteId) });
    return { ok: true, jobId: job.id, queue: QUEUE_SYNC };
  }

  /**
   * Port of `category_tree.py`'s `map_site_categories` trigger — see
   * kalapix-worker's `sync` queue, job name 'map-site-categories'.
   * Read-only against WooCommerce; writes only local `taxonomy_maps`, so
   * (unlike `sync-category-tree`/`categorize-products`) this is safe to
   * run live without special gating.
   */
  async enqueueMapSiteCategories(siteId: number): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues
      .getQueue(QUEUE_SYNC)
      .add('map-site-categories', { siteId }, { jobId: MAP_CATEGORIES_JOB_ID(siteId) });
    return { ok: true, jobId: job.id, queue: QUEUE_SYNC };
  }

  /**
   * Port of `category_tree.py`'s `sync_category_tree_to_wc` trigger — see
   * kalapix-worker's `sync` queue, job name 'sync-category-tree-to-wc'.
   * ⚠️ WRITES new product categories to the real WooCommerce store — must
   * only ever be invoked with the user's explicit go-ahead for that
   * specific run, same as `categorize-products`.
   */
  async enqueueSyncCategoryTreeToWc(siteId: number): Promise<{ ok: boolean; jobId: string | undefined; queue: string }> {
    await this.getSiteOrThrow(siteId);
    const job = await this.queues
      .getQueue(QUEUE_SYNC)
      .add('sync-category-tree-to-wc', { siteId }, { jobId: SYNC_CATEGORY_TREE_JOB_ID(siteId) });
    return { ok: true, jobId: job.id, queue: QUEUE_SYNC };
  }

  /**
   * Port of `category_tree.py`'s `plan_wc_sync` — read-only, local DB
   * only: how many category nodes `sync-category-tree` would create vs.
   * reuse for this site, without touching WooCommerce or scraping anything.
   */
  async planWcSync(siteId: number): Promise<{ totalNodes: number; alreadyMapped: number; toCreate: number }> {
    await this.getSiteOrThrow(siteId);
    const totalNodes = await this.prisma.taxonomyTerm.count({ where: { kind: 'category' } });
    // Distinct taxonomyTermId, not row count — several old wc_category_ids
    // can legitimately map onto one taxonomy node (fan-in merge), so
    // counting rows would overcount "already mapped" nodes.
    const distinctMapped = await this.prisma.taxonomyMap.findMany({
      where: { siteId, kind: 'category' },
      distinct: ['taxonomyTermId'],
      select: { taxonomyTermId: true },
    });
    const alreadyMapped = distinctMapped.length;
    return { totalNodes, alreadyMapped, toCreate: totalNodes - alreadyMapped };
  }

  /**
   * Read-only dry-run coverage estimate — port of the spirit of
   * `plan_wc_sync` (no writes anywhere, local DB only): for a site's
   * WC-published products (`wpProductId > 0`), how many barcodes already
   * have a resolved+mappable category in `product_sources`/`taxonomy_maps`
   * from a previous categorization run, without querying any external
   * site or WooCommerce live.
   */
  async categorizationCoverage(siteId: number): Promise<{ eligible: number; alreadyResolved: number; mappable: number }> {
    await this.getSiteOrThrow(siteId);

    const eligible = await this.prisma.storeProduct.count({ where: { siteId, wpProductId: { gt: 0 } } });

    const rows = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(DISTINCT sp.barcode) AS count
      FROM store_products sp
      WHERE sp."siteId" = ${siteId} AND sp."wpProductId" > 0
        AND EXISTS (
          SELECT 1 FROM product_sources ps
          WHERE ps.barcode = sp.barcode AND ps."categoryPath" != ''
        )
    `;
    const alreadyResolved = Number(rows[0]?.count ?? 0);

    const mappableRows = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(DISTINCT sp.barcode) AS count
      FROM store_products sp
      JOIN product_sources ps ON ps.barcode = sp.barcode AND ps."categoryPath" != ''
      JOIN taxonomy_terms tt ON tt."fullPath" = ps."categoryPath" AND tt.kind = 'category'
      JOIN taxonomy_maps tm ON tm."taxonomyTermId" = tt.id AND tm."siteId" = ${siteId} AND tm.kind = 'category'
      WHERE sp."siteId" = ${siteId} AND sp."wpProductId" > 0
    `;
    const mappable = Number(mappableRows[0]?.count ?? 0);

    return { eligible, alreadyResolved, mappable };
  }

  /**
   * Port of `POST /api/sync/{id}/cancel` — Python's version cancelled
   * whatever single job its in-process job_manager currently had running
   * for this site_id (any type). BullMQ jobs here aren't tracked by a
   * central per-site registry, so this cancels specifically the three
   * deterministic-jobId bulk fetch triggers above (the ones this
   * cancel endpoint's siblings in Python's same code block start) — not
   * an arbitrary job for the site. `sync`/`pre-check` jobs (timestamped
   * jobIds) are cancelled individually via `POST /api/v1/jobs/:queue/:id/cancel`.
   */
  async cancelFetchJobs(
    siteId: number,
  ): Promise<{ cancelled: string[]; stillRunning: string[]; alreadyFinished: string[]; notFound: string[] }> {
    await this.getSiteOrThrow(siteId);
    const candidates: { label: string; queue: string; jobId: string }[] = [
      { label: 'image-fetch', queue: QUEUE_FETCH, jobId: IMAGE_FETCH_JOB_ID(siteId) },
      { label: 'snapp-fetch', queue: QUEUE_SNAPP, jobId: SNAPP_FETCH_JOB_ID(siteId) },
      { label: 'wecobox-bulk-approval', queue: QUEUE_FETCH, jobId: WECOBOX_APPROVE_JOB_ID(siteId) },
      { label: 'categorize-products', queue: QUEUE_SYNC, jobId: CATEGORIZE_JOB_ID(siteId) },
      { label: 'fetch-wp-ids', queue: QUEUE_SYNC, jobId: FETCH_WP_IDS_JOB_ID(siteId) },
      { label: 'map-categories', queue: QUEUE_SYNC, jobId: MAP_CATEGORIES_JOB_ID(siteId) },
      { label: 'sync-category-tree', queue: QUEUE_SYNC, jobId: SYNC_CATEGORY_TREE_JOB_ID(siteId) },
    ];

    const cancelled: string[] = [];
    const stillRunning: string[] = [];
    const alreadyFinished: string[] = [];
    const notFound: string[] = [];

    for (const c of candidates) {
      const job = await this.queues.getQueue(c.queue).getJob(c.jobId);
      if (!job) {
        notFound.push(c.label);
        continue;
      }
      const state = await job.getState();
      if (state === 'active') {
        stillRunning.push(c.label);
        continue;
      }
      // Only 'waiting'/'delayed' jobs are meaningfully cancellable — a
      // completed/failed job's record is left alone (a client may still
      // want to poll its result via GET /api/v1/jobs/:queue/:id) rather
      // than being silently deleted just because it matched this site's
      // deterministic jobId.
      if (state === 'completed' || state === 'failed') {
        alreadyFinished.push(c.label);
        continue;
      }
      await job.remove();
      cancelled.push(c.label);
    }

    return { cancelled, stillRunning, alreadyFinished, notFound };
  }

  /** Port of placeholder_manager.py's set_site_placeholder_bytes(). */
  async setPlaceholder(siteId: number, file: UploadedImageFile) {
    const site = await this.getSiteOrThrow(siteId);
    if (!site.wpUser || !site.wpAppPassword) {
      return { ok: false, error: 'WordPress Application Password تنظیم نشده' };
    }

    const wp = new WordPressClient({
      wpUrl: site.wpUrl,
      wpUser: site.wpUser,
      wpAppPassword: decryptSecret(site.wpAppPassword),
    });

    const ext = (file.originalname.match(/\.[^.]+$/)?.[0] ?? '.png').toLowerCase();
    let media;
    try {
      media = await wp.uploadMedia(file.buffer, `placeholder-${site.id}${ext}`, `Placeholder - ${site.name}`);
    } catch (e) {
      await this.prisma.operationLog.create({
        data: {
          action: 'placeholder_set',
          target: site.name,
          status: 'fail',
          details: e instanceof Error ? e.message : String(e),
          siteId: site.id,
        },
      });
      return { ok: false, error: `آپلود به وردپرس ناموفق: ${e instanceof Error ? e.message : String(e)}` };
    }

    const result = { ok: true, mediaId: media.id, url: media.sourceUrl, wcSettingOk: false, error: '' };

    if (site.wcKey && site.wcSecret) {
      try {
        const wc = new WooCommerceClient({
          wpUrl: site.wpUrl,
          wcKey: site.wcKey,
          wcSecret: decryptSecret(site.wcSecret),
        });
        await wc.setPlaceholderImage(media.id);
        result.wcSettingOk = true;
      } catch (e) {
        result.error =
          'عکس آپلود شد اما تنظیم خودکار در ووکامرس ناموفق بود — به‌صورت دستی از ووکامرس > تنظیمات > محصولات تنظیم کنید ' +
          `(${e instanceof Error ? e.message : String(e)})`;
      }
    } else {
      result.error = 'WooCommerce API تنظیم نشده — تنظیم placeholder باید دستی انجام شود';
    }

    await this.prisma.site.update({ where: { id: site.id }, data: { placeholderPath: media.sourceUrl } });
    await this.prisma.operationLog.create({
      data: {
        action: 'placeholder_set',
        target: site.name,
        status: result.wcSettingOk ? 'ok' : 'partial',
        details: `media_id=${media.id} url=${media.sourceUrl}`,
        siteId: site.id,
      },
    });
    return result;
  }

  /** Port of site_manager.py's import_store_excel() — see import-store-excel.ts. */
  async importExcel(siteId: number, file: UploadedImageFile) {
    await this.getSiteOrThrow(siteId);
    return importStoreExcel(this.prisma, siteId, file.buffer);
  }

  private async getSiteOrThrow(id: number) {
    const site = await this.prisma.site.findUnique({ where: { id } });
    if (!site) throw new NotFoundException(`سایت با id=${id} پیدا نشد`);
    return site;
  }
}
