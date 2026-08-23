import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { KalapixS3Service } from '../s3/s3.service';
import { toSkipTake } from '../common/pagination-query.dto';
import { downloadImage } from '../common/download-image';
import { SnappMatchesQueryDto } from './dto/snapp-matches-query.dto';
import { confirmSnappMatchCore } from './snapp-match.util';
import { extractSnappSearchResults, fuzzyMatchName } from './search-import.util';

const STALE_STATUSES = new Set(['uploaded', 'has_image']);

@Injectable()
export class SnappMatchesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: KalapixS3Service,
  ) {}

  /** Port of SnappMatchRepo.get_pending(). */
  async listPending(query: SnappMatchesQueryDto) {
    const { page, limit, skip, take } = toSkipTake(query);
    const where: Prisma.SnappMatchWhereInput = {
      status: 'pending',
      ...(query.siteId ? { storeProduct: { siteId: query.siteId } } : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.snappMatch.findMany({
        where,
        include: { storeProduct: true, snappProduct: true },
        orderBy: [{ matchScore: 'desc' }, { createdAt: 'desc' }],
        skip,
        take,
      }),
      this.prisma.snappMatch.count({ where }),
    ]);

    const items = rows.map((row) => ({
      id: row.id,
      matchScore: row.matchScore,
      matchMethod: row.matchMethod,
      status: row.status,
      createdAt: row.createdAt,
      storeProductId: row.storeProduct.id,
      sku: row.storeProduct.sku,
      barcode: row.storeProduct.barcode,
      wcName: row.storeProduct.name,
      siteId: row.storeProduct.siteId,
      snappId: row.snappProduct.snappId,
      snappTitle: row.snappProduct.title,
      brandTitle: row.snappProduct.brandTitle,
      categoryTitle: row.snappProduct.categoryTitle,
      subcategoryTitle: row.snappProduct.subcategoryTitle,
      productEntity: row.snappProduct.productEntity,
      description: row.snappProduct.description,
      imageUrl: row.snappProduct.imageUrl,
      minPrice: row.snappProduct.minPrice,
      vendorCode: row.snappProduct.vendorCode,
    }));

    return { items, total, page, limit };
  }

  /** Port of snapp_fetcher.confirm_and_download(). */
  async confirm(matchId: number): Promise<{ ok: boolean; imageId?: number | null; barcode?: string; error?: string; hadGoogleUnverified?: boolean }> {
    const core = await this.prisma.$transaction((tx) => confirmSnappMatchCore(tx, matchId));
    if (!core.ok || !core.barcode) {
      return { ok: false, error: `match_id=${matchId} پیدا نشد` };
    }

    const { barcode, siteId, storeProductId } = core;
    let imageId = core.verifiedImageId ?? null;

    if (!imageId) {
      const match = await this.prisma.snappMatch.findUnique({
        where: { id: matchId },
        include: { snappProduct: true },
      });
      const imageUrl = match?.snappProduct.imageUrl ?? '';
      if (!imageUrl) {
        return { ok: true, imageId: null, barcode, error: 'image_url ندارد' };
      }

      const downloaded = await downloadImage(imageUrl);
      if (!downloaded) {
        return { ok: true, imageId: null, barcode, error: 'دانلود ناموفق' };
      }

      imageId = await this.prisma.$transaction(async (tx) => {
        const image = await tx.image.create({
          data: {
            filename: '',
            filepath: `snapp:${matchId}`,
            storageKey: '',
            barcode,
            width: 0,
            height: 0,
            fileSize: downloaded.buffer.length,
            sha256Hash: downloaded.sha256Hash,
            extension: downloaded.extension,
            source: 'snapp',
            verified: true,
          },
        });
        const storageKey = `${barcode}/${image.id}.${downloaded.extension}`;
        await this.s3.uploadBuffer(
          storageKey,
          downloaded.buffer,
          `image/${downloaded.extension === 'jpg' ? 'jpeg' : downloaded.extension}`,
        );
        await tx.image.update({
          where: { id: image.id },
          data: { storageKey, filename: storageKey.split('/').pop() },
        });

        const product = await tx.product.findFirst({ where: { barcode } });
        if (product) {
          await tx.match.create({
            data: { productId: product.id, imageId: image.id, method: 'snapp', confidence: 0.9, slot: 1 },
          });
        }
        return image.id;
      });
    }

    const hadGoogleUnverified = await this.prisma.$transaction(async (tx) => {
      const googleImages = await tx.image.findMany({ where: { barcode, source: 'google' }, select: { id: true } });
      const googleIds = googleImages.map((i) => i.id);
      if (googleIds.length > 0) {
        await tx.image.updateMany({ where: { id: { in: googleIds } }, data: { verified: false } });
        await tx.match.deleteMany({ where: { imageId: { in: googleIds } } });
      }

      if (imageId && siteId !== undefined && storeProductId !== undefined) {
        const existing = await tx.syncStatus.findUnique({
          where: { siteId_storeProductId_slot: { siteId, storeProductId, slot: 1 } },
        });
        if (!existing) {
          await tx.syncStatus.create({
            data: { siteId, storeProductId, slot: 1, status: 'pending', imageId },
          });
        } else {
          const nextStatus = STALE_STATUSES.has(existing.status) ? 'outdated' : 'pending';
          await tx.syncStatus.update({
            where: { id: existing.id },
            data: { status: nextStatus, imageId, errorMessage: '' },
          });
        }
      }

      return googleIds.length > 0;
    });

    return { ok: true, imageId, barcode, hadGoogleUnverified };
  }

  /** Port of SnappMatchRepo.reject(). */
  async reject(matchId: number): Promise<{ ok: boolean }> {
    await this.prisma.snappMatch.update({
      where: { id: matchId },
      data: { status: 'rejected', rejectedAt: new Date() },
    });
    return { ok: true };
  }

  /**
   * Port of `process_search_json(data, auto_fetch=False)` for
   * `POST /api/v1/snapp-matches/search-import` — pastes a Snapp search API
   * response (copied from a browser network tab, since the API geo-blocks
   * some IPs) and fuzzy-matches each result against known store-product
   * names/prices, registering the barcode↔snappId mapping on `SkuMap` for
   * anything that clears the 0.40 score threshold. No image download here
   * (`auto_fetch=False`) — that happens later via the `kalapix:snapp` queue
   * or the existing snapp-matches confirm flow.
   */
  async processSearchImport(payload: unknown): Promise<{ ok: boolean; matched: number; unmatched: number }> {
    const results = extractSnappSearchResults(payload);
    if (!results.length) return { ok: false, matched: 0, unmatched: 0 };

    const productNames = await this.prisma.storeProduct.findMany({
      where: { siteId: 1, barcode: { not: '' } },
      select: { barcode: true, name: true, livePrice: true },
    });
    const candidateRows = productNames
      .filter((p) => p.barcode.length === 13)
      .map((p) => ({ barcode: p.barcode, name: p.name, livePrice: p.livePrice }));

    let matched = 0;
    let unmatched = 0;

    for (const item of results) {
      const imgUrl = item.images?.[0]?.main;
      if (!item.id || !imgUrl) continue;

      const { barcode, score } = fuzzyMatchName(item.title ?? '', candidateRows, item.min_price ?? 0);
      if (barcode && score >= 0.4) {
        matched++;
        await this.prisma.skuMap.updateMany({ where: { barcode }, data: { snappProductId: item.id } });
      } else {
        unmatched++;
      }
    }

    return { ok: true, matched, unmatched };
  }
}
