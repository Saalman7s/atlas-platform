import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Ported 1:1 from the legacy Python dashboard's `_dash_data()`
 * (kalapix/dashboard/api.py) and `SyncStatusRepo.get_summary()`
 * (kalapix/database.py) so the numbers match exactly — see
 * docs/kalapix/MIGRATION_PLAN.md phase 3 acceptance criterion.
 */
@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats() {
    const [
      totalImages,
      localImages,
      googleImages,
      verifiedImages,
      snappVerified,
      duplicateImages,
      totalProductsRows,
      matchedProductsRows,
      googleUnverified,
      imageCandidatesPending,
      issues,
      recentLog,
      sites,
      snappStats,
    ] = await Promise.all([
      this.prisma.image.count({ where: { isDuplicate: false } }),
      this.prisma.image.count({ where: { isDuplicate: false, source: 'local' } }),
      this.prisma.image.count({ where: { isDuplicate: false, source: 'google' } }),
      this.prisma.image.count({ where: { isDuplicate: false, verified: true } }),
      this.prisma.image.count({
        where: { isDuplicate: false, source: 'snapp', verified: true },
      }),
      this.prisma.image.count({ where: { isDuplicate: true } }),
      this.prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(DISTINCT barcode) AS count FROM products
      `,
      this.prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(DISTINCT p.barcode) AS count
        FROM products p
        JOIN matches m ON p.id = m."productId"
        JOIN images i ON m."imageId" = i.id
        WHERE i.verified = true AND i."isDuplicate" = false
      `,
      this.googleUnverifiedCount(),
      this.imageCandidatesPendingCount(),
      this.prisma.issue.findMany({
        where: { resolved: false },
        orderBy: [{ severity: 'asc' }, { createdAt: 'desc' }],
        take: 50,
      }),
      this.prisma.operationLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      this.getSites(),
      this.getSnappStats(),
    ]);

    const totalProducts = Number(totalProductsRows[0]?.count ?? 0);
    const matchedProducts = Number(matchedProductsRows[0]?.count ?? 0);

    return {
      totalImages,
      localImages,
      googleImages,
      verifiedImages,
      googleUnverified,
      snappVerified,
      duplicateImages,
      totalProducts,
      matchedProducts,
      unmatchedProducts: totalProducts - matchedProducts,
      totalSites: sites.length,
      sites,
      issues,
      recentLog,
      imageCandidatesPending,
      snappPending: snappStats.pending,
      snappConfirmed: snappStats.confirmed,
      snappTotal: snappStats.total,
    };
  }

  /** Port of `SnappMatchRepo.get_stats()` (database.py) — folded into `/api/v1/stats` like the Python `_dash_data()` did, rather than kept as the dead standalone `/api/snapp/stats` route. */
  private async getSnappStats() {
    const [total, pending, confirmed] = await Promise.all([
      this.prisma.snappMatch.count(),
      this.prisma.snappMatch.count({ where: { status: 'pending' } }),
      this.prisma.snappMatch.count({ where: { status: 'confirmed' } }),
    ]);
    return { total, pending, confirmed };
  }

  /**
   * `gu` in the Python source: google, unverified, non-duplicate images
   * whose barcode belongs to a store product on a `skuSource='code'`
   * site, and that have no verified snapp image for the same barcode.
   */
  private async googleUnverifiedCount(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*) AS count
      FROM images i
      WHERE i.source = 'google' AND i.verified = false AND i."isDuplicate" = false
        AND EXISTS (
          SELECT 1 FROM store_products sp
          JOIN sites s ON sp."siteId" = s.id
          WHERE sp.barcode = i.barcode AND s."skuSource" = 'code'
        )
        AND NOT EXISTS (
          SELECT 1 FROM images i_s
          WHERE i_s.barcode = i.barcode AND i_s.source = 'snapp' AND i_s.verified = true
        )
    `;
    return Number(rows[0]?.count ?? 0);
  }

  /** `gc_pending` in the Python source — same predicate, distinct barcode count. */
  private async imageCandidatesPendingCount(): Promise<number> {
    const rows = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(DISTINCT i.barcode) AS count
      FROM images i
      WHERE i.source = 'google' AND i.verified = false AND i."isDuplicate" = false
        AND EXISTS (
          SELECT 1 FROM store_products sp
          JOIN sites s ON sp."siteId" = s.id
          WHERE sp.barcode = i.barcode AND s."skuSource" = 'code'
        )
        AND NOT EXISTS (
          SELECT 1 FROM images i_s
          WHERE i_s.barcode = i.barcode AND i_s.source = 'snapp' AND i_s.verified = true
        )
    `;
    return Number(rows[0]?.count ?? 0);
  }

  private async getSites() {
    const sites = await this.prisma.site.findMany({ orderBy: { id: 'asc' } });

    return Promise.all(
      sites.map(async (site) => {
        const [summary, total] = await Promise.all([
          this.getSyncSummary(site.id),
          this.prisma.storeProduct.count({ where: { siteId: site.id } }),
        ]);

        return {
          id: site.id,
          name: site.name,
          domain: site.domain,
          skuSource: site.skuSource,
          wcSet: Boolean(site.wcKey),
          wpSet: Boolean(site.wpUser),
          total,
          pending: summary.pending,
          pendingReady: summary.pendingReady,
          pendingGoogle: summary.pendingGoogle,
          pendingNoImage: summary.pendingNoImage,
          pendingSnapp: 0, // deprecated in the Python source
          outdatedReady: summary.outdatedReady,
          synced: summary.uploaded,
          failed: summary.failed,
          noImage: summary.noImage,
          outdated: summary.outdated,
          hasImage: summary.hasImage,
          notInWc: summary.notInWc,
          wcProductCount: site.wcProductCount,
          wcNoBarcode: site.wcNoBarcode,
          runningJob: null,
        };
      }),
    );
  }

  /**
   * Ported from `SyncStatusRepo.get_summary` (database.py:1159-1207).
   * Only `slot=1` (primary image) counts — slot 2 is the "second image"
   * and is deliberately excluded from every aggregate here.
   */
  private async getSyncSummary(siteId: number) {
    const statusCounts = await this.prisma.$queryRaw<{ status: string; cnt: bigint }[]>`
      SELECT status, COUNT(*) AS cnt
      FROM sync_statuses
      WHERE "siteId" = ${siteId} AND slot = 1
      GROUP BY status
    `;
    const byStatus: Record<string, number> = {};
    for (const row of statusCounts) {
      byStatus[row.status] = Number(row.cnt);
    }

    const breakdown = await this.prisma.$queryRaw<
      { total: bigint; ready: bigint; has_candidates: bigint; no_image: bigint }[]
    >`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN COALESCE(vi.cnt, 0) > 0 THEN 1 ELSE 0 END) AS ready,
        SUM(CASE WHEN COALESCE(vi.cnt, 0) = 0
                  AND COALESCE(gc.cnt, 0) > 0 THEN 1 ELSE 0 END) AS has_candidates,
        SUM(CASE WHEN COALESCE(vi.cnt, 0) = 0
                  AND COALESCE(gc.cnt, 0) = 0 THEN 1 ELSE 0 END) AS no_image
      FROM sync_statuses ss
      JOIN store_products sp ON sp.id = ss."storeProductId"
      LEFT JOIN (
        SELECT barcode, COUNT(*) AS cnt FROM images
        WHERE verified = true AND "isDuplicate" = false AND barcode != ''
        GROUP BY barcode
      ) vi ON vi.barcode = sp.barcode
      LEFT JOIN (
        SELECT barcode, COUNT(*) AS cnt FROM image_candidates
        WHERE status = 'pending'
        GROUP BY barcode
      ) gc ON gc.barcode = sp.barcode
      WHERE ss."siteId" = ${siteId} AND ss.status = 'pending' AND ss.slot = 1
    `;
    const b = breakdown[0];
    const pendingReadyBase = Number(b?.ready ?? 0);
    const pendingGoogle = Number(b?.has_candidates ?? 0);
    const pendingNoImage = Number(b?.no_image ?? 0);

    const outdatedRow = await this.prisma.$queryRaw<{ cnt: bigint }[]>`
      SELECT COUNT(*) AS cnt
      FROM sync_statuses ss
      JOIN store_products sp ON sp.id = ss."storeProductId"
      WHERE ss."siteId" = ${siteId} AND ss.status = 'outdated' AND ss.slot = 1
        AND ss."imageId" IS NOT NULL
    `;
    const outdatedReady = Number(outdatedRow[0]?.cnt ?? 0);

    return {
      pending: byStatus['pending'] ?? 0,
      uploaded: byStatus['uploaded'] ?? 0,
      failed: byStatus['failed'] ?? 0,
      // Distinct from `pendingNoImage` below (a breakdown of *why* a
      // 'pending' row has no image yet) — this is the sync_status row's own
      // status='no_image' value, set by sync-product.ts when a real sync
      // attempt confirmed no verified image exists. See docs/kalapix/ROADMAP.md.
      noImage: byStatus['no_image'] ?? 0,
      outdated: byStatus['outdated'] ?? 0,
      hasImage: byStatus['has_image'] ?? 0,
      notInWc: byStatus['not_in_wc'] ?? 0,
      pendingReady: pendingReadyBase + outdatedReady,
      pendingGoogle,
      pendingNoImage,
      outdatedReady,
    };
  }
}
