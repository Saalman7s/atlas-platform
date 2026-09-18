import type { Queue } from 'bullmq';
import { prisma } from '../prisma';
import { autoApproveFromIranianSites } from './iranian-auto-approve';
import { selectStage1Candidates, type CandidateRow } from './image-fetch-site-core';

const PROGRESS_LOG_INTERVAL_MS = 30_000;

function logProgress(message: string, extra: Record<string, unknown> = {}) {
  process.stdout.write(
    JSON.stringify({ timestamp: new Date().toISOString(), level: 'log', context: 'ImageFetchSite', message, ...extra }) + '\n',
  );
}

export type ImageFetchSiteOptions = { maxProducts?: number; force?: boolean; iranianOnly?: boolean };
export type ImageFetchSiteResult = {
  total: number;
  wecoboxApproved: number;
  wecoboxFailed: number;
  queued: number;
  notFound?: number;
};

/**
 * Port of `dashboard/jobs.py`'s `run_image_fetch` — Python ran this
 * synchronously end-to-end via a host-side watcher (`image_fetch_watcher.py`)
 * polling request/done files; here "stage 2" (external sources) is instead
 * a fan-out of already-queued `fetch-barcode` jobs (`kalapix:fetch`'s
 * existing per-barcode multi-source search, see dispatcher.ts) — this job
 * returns as soon as they're queued rather than blocking for the watcher's
 * result. "Stage 1" (auto-approve from direct sources, see
 * `image-fetch-site-core.ts`'s `selectStage1Candidates`) still runs inline
 * here since it's fast local work, matching Python's synchronous
 * per-barcode loop. Until 2026-09-18 this stage only ran for
 * '626'-prefixed (Iranian) barcodes, skipping straight to the low-precision
 * google queue for every other origin even though `searchWcStoreApi`'s
 * exact-SKU match is origin-blind — see docs/kalapix/
 * IMAGE_COVERAGE_STRATEGY.md §3 for the coverage-gap evidence that
 * motivated removing that gate. The non-force query below matches slot-1
 * status 'no_image' as well as 'pending': commit 0e22aa0e renamed
 * sync-product.ts's "confirmed no verified image yet" terminal state from
 * 'failed' to 'no_image' (and excluded it from sync-site-core.ts's
 * NEEDS_SYNC_STATUSES, so plain site-syncs stop re-hitting WooCommerce for
 * it) but this selection query — the thing meant to resolve that state by
 * finding an image — was never updated to match; left at 'pending' only, it
 * selected zero rows against a fully-synced-at-least-once site (no slot-1
 * row is ever 'pending' again once synced) and stage 1 silently did nothing.
 */
export async function runImageFetchForSite(
  fetchQueue: Queue,
  siteId: number,
  opts: ImageFetchSiteOptions = {},
): Promise<ImageFetchSiteResult> {
  const { maxProducts = 0, force = false, iranianOnly = false } = opts;

  // Postgres (unlike SQLite, which Python's version relied on) rejects
  // `SELECT DISTINCT ... ORDER BY <expr not in select list>` — barcode can
  // legitimately repeat across multiple store_products rows for a site
  // (data-entry/import merges), so DISTINCT is still needed even though the
  // outer query now just orders by id (a '626'-prefix priority order used
  // to live here too — dropped 2026-09-18 alongside the stage-1 gate below,
  // since it silently pushed non-Iranian rows to the back of any
  // maxProducts-truncated batch).
  let rows: CandidateRow[];
  if (force) {
    rows = await prisma.$queryRaw<CandidateRow[]>`
      SELECT barcode, name FROM (
        SELECT DISTINCT ON (sp.barcode) sp.barcode, sp.name, sp.id
        FROM store_products sp
        JOIN sites s ON sp."siteId" = s.id
        WHERE s.id = ${siteId} AND s."skuSource" = 'code'
          AND NOT EXISTS (
            SELECT 1 FROM images i WHERE i.barcode = sp.barcode AND i.verified = true AND i."isDuplicate" = false
          )
          AND NOT EXISTS (
            SELECT 1 FROM images i_s WHERE i_s.barcode = sp.barcode AND i_s.source = 'snapp' AND i_s.verified = true
          )
          AND (
            EXISTS (
              SELECT 1 FROM images i_g WHERE i_g.barcode = sp.barcode AND i_g.source = 'google' AND i_g.verified = false AND i_g."isDuplicate" = false
            )
            OR EXISTS (
              SELECT 1 FROM images i_r WHERE i_r.barcode = sp.barcode AND i_r.source = 'google' AND i_r."isDuplicate" = true
            )
          )
        ORDER BY sp.barcode, sp.id
      ) t
      ORDER BY t.id ASC
    `;
  } else {
    rows = await prisma.$queryRaw<CandidateRow[]>`
      SELECT barcode, name FROM (
        SELECT DISTINCT ON (sp.barcode) sp.barcode, sp.name, sp.id
        FROM sync_statuses ss
        JOIN store_products sp ON sp.id = ss."storeProductId"
        WHERE ss."siteId" = ${siteId} AND ss.slot = 1 AND ss.status IN ('pending', 'no_image')
          AND NOT EXISTS (
            SELECT 1 FROM images i WHERE i.barcode = sp.barcode AND i.verified = true AND i."isDuplicate" = false
          )
          AND NOT EXISTS (
            SELECT 1 FROM image_candidates gc WHERE gc.barcode = sp.barcode AND gc.status = 'pending'
          )
        ORDER BY sp.barcode, sp.id
      ) t
      ORDER BY t.id ASC
    `;
  }

  const total = rows.length;
  if (maxProducts > 0) rows = rows.slice(0, maxProducts);
  if (!rows.length) return { total: 0, wecoboxApproved: 0, wecoboxFailed: 0, queued: 0 };

  let wecoboxApproved = 0;
  let wecoboxFailed = 0;
  const remaining: CandidateRow[] = [];

  const stage1Rows = selectStage1Candidates(rows, force);
  const runStartedAt = Date.now();
  let lastLoggedAt = runStartedAt;
  let processed = 0;

  for (const row of stage1Rows) {
    const result = await autoApproveFromIranianSites(row.barcode, row.name);
    if (result.approved) {
      wecoboxApproved++;
    } else {
      remaining.push(row);
      if (result.reason !== 'already_verified') wecoboxFailed++;
    }
    processed++;

    const now = Date.now();
    if (now - lastLoggedAt >= PROGRESS_LOG_INTERVAL_MS) {
      lastLoggedAt = now;
      logProgress('stage-1 progress', {
        siteId,
        processed,
        total: stage1Rows.length,
        approved: wecoboxApproved,
        failed: wecoboxFailed,
        elapsedSec: Math.round((now - runStartedAt) / 1000),
      });
    }
  }
  if (stage1Rows.length) {
    logProgress('stage-1 complete', {
      siteId,
      processed,
      total: stage1Rows.length,
      approved: wecoboxApproved,
      failed: wecoboxFailed,
      elapsedSec: Math.round((Date.now() - runStartedAt) / 1000),
    });
  }
  if (force) {
    // Python skips the wecobox stage entirely in force mode ("همه منابع دیگر").
    remaining.push(...rows);
  }

  if (!remaining.length) return { total, wecoboxApproved, wecoboxFailed, queued: 0 };
  if (iranianOnly) return { total, wecoboxApproved, wecoboxFailed, queued: 0, notFound: remaining.length };

  for (const row of remaining) {
    await fetchQueue.add('fetch-barcode', { barcode: row.barcode, productName: row.name }, { jobId: `fetch-barcode-${row.barcode}` });
  }
  return { total, wecoboxApproved, wecoboxFailed, queued: remaining.length };
}

export type WecoboxBulkApprovalResult = { total: number; approved: number; skipped: number };

/**
 * Port of `dashboard/jobs.py`'s `run_wecobox_bulk_approval` — Python
 * delegated to a host-side watcher polling request/progress/done files;
 * here it runs inline since kalapix-worker (unlike the old Python sandbox)
 * has direct outbound network access, no host-watcher indirection needed.
 * Despite the name, `autoApproveFromIranianSites` tries every direct source
 * (not just wecobox); until 2026-09-18 this query also restricted the
 * candidate set to `p.barcode LIKE '626%'` (Iranian barcodes only) — dropped
 * for the same reason as the `image-fetch-site` stage-1 gate above:
 * `searchWcStoreApi`'s exact-SKU match doesn't care about barcode origin.
 */
export async function runWecoboxBulkApproval(siteId: number, limit = 0): Promise<WecoboxBulkApprovalResult> {
  const rows = await prisma.$queryRaw<{ barcode: string; name: string }[]>`
    SELECT DISTINCT p.barcode, p.name
    FROM products p
    JOIN store_products sp ON sp.barcode = p.barcode
    WHERE sp."siteId" = ${siteId}
      AND NOT EXISTS (
        SELECT 1 FROM images i WHERE i.barcode = p.barcode AND i.verified = true AND i."isDuplicate" = false
      )
    ORDER BY p.barcode DESC
  `;

  const picked = limit > 0 ? rows.slice(0, limit) : rows;
  if (!picked.length) return { total: 0, approved: 0, skipped: 0 };

  let approved = 0;
  for (const row of picked) {
    const result = await autoApproveFromIranianSites(row.barcode, row.name);
    if (result.approved) approved++;
  }
  return { total: picked.length, approved, skipped: picked.length - approved };
}
