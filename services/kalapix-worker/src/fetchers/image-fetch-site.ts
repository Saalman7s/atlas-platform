import type { Queue } from 'bullmq';
import { prisma } from '../prisma';
import { autoApproveFromIranianSites } from './iranian-auto-approve';

export type ImageFetchSiteOptions = { maxProducts?: number; force?: boolean; iranianOnly?: boolean };
export type ImageFetchSiteResult = {
  total: number;
  wecoboxApproved: number;
  wecoboxFailed: number;
  queued: number;
  notFound?: number;
};

type CandidateRow = { barcode: string; name: string };

/**
 * Port of `dashboard/jobs.py`'s `run_image_fetch` — Python ran this
 * synchronously end-to-end via a host-side watcher (`image_fetch_watcher.py`)
 * polling request/done files; here "stage 2" (external sources) is instead
 * a fan-out of already-queued `fetch-barcode` jobs (`kalapix:fetch`'s
 * existing per-barcode multi-source search, see dispatcher.ts) — this job
 * returns as soon as they're queued rather than blocking for the watcher's
 * result. "Stage 1" (auto-approve from direct Iranian sources for
 * '626'-prefixed barcodes) still runs inline here since it's fast local
 * work, matching Python's synchronous per-barcode loop.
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
  // (data-entry/import merges), so DISTINCT is still needed; the priority
  // ordering is applied in an outer query instead, over one row per barcode.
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
      ORDER BY CASE WHEN t.barcode LIKE '626%' THEN 0 ELSE 1 END ASC, t.id ASC
    `;
  } else {
    rows = await prisma.$queryRaw<CandidateRow[]>`
      SELECT barcode, name FROM (
        SELECT DISTINCT ON (sp.barcode) sp.barcode, sp.name, sp.id
        FROM sync_statuses ss
        JOIN store_products sp ON sp.id = ss."storeProductId"
        WHERE ss."siteId" = ${siteId} AND ss.slot = 1 AND ss.status = 'pending'
          AND NOT EXISTS (
            SELECT 1 FROM images i WHERE i.barcode = sp.barcode AND i.verified = true AND i."isDuplicate" = false
          )
          AND NOT EXISTS (
            SELECT 1 FROM image_candidates gc WHERE gc.barcode = sp.barcode AND gc.status = 'pending'
          )
        ORDER BY sp.barcode, sp.id
      ) t
      ORDER BY CASE WHEN t.barcode LIKE '626%' THEN 0 ELSE 1 END ASC, t.id ASC
    `;
  }

  const total = rows.length;
  if (maxProducts > 0) rows = rows.slice(0, maxProducts);
  if (!rows.length) return { total: 0, wecoboxApproved: 0, wecoboxFailed: 0, queued: 0 };

  let wecoboxApproved = 0;
  let wecoboxFailed = 0;
  const remaining: CandidateRow[] = [];

  if (force) {
    // Python skips the wecobox stage entirely in force mode ("همه منابع دیگر").
    remaining.push(...rows);
  } else {
    for (const row of rows) {
      if (!row.barcode.startsWith('626')) {
        remaining.push(row);
        continue;
      }
      const result = await autoApproveFromIranianSites(row.barcode, row.name);
      if (result.approved) {
        wecoboxApproved++;
      } else {
        remaining.push(row);
        if (result.reason !== 'already_verified') wecoboxFailed++;
      }
    }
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
 */
export async function runWecoboxBulkApproval(siteId: number, limit = 0): Promise<WecoboxBulkApprovalResult> {
  const rows = await prisma.$queryRaw<{ barcode: string; name: string }[]>`
    SELECT DISTINCT p.barcode, p.name
    FROM products p
    JOIN store_products sp ON sp.barcode = p.barcode
    WHERE sp."siteId" = ${siteId} AND p.barcode LIKE '626%'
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
