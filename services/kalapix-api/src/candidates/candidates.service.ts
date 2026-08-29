import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { KalapixS3Service } from '../s3/s3.service';
import { toSkipTake } from '../common/pagination-query.dto';
import { CandidatesQueryDto } from './dto/candidates-query.dto';
import { PaginationQueryDto } from '../common/pagination-query.dto';
import { downloadImage } from '../common/download-image';
import { enqueueSyncForBarcode } from '../common/enqueue-sync';
import { confirmSnappMatchCore } from '../snapp-matches/snapp-match.util';

type Tx = Prisma.TransactionClient;

@Injectable()
export class CandidatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: KalapixS3Service,
  ) {}

  async listPending(query: CandidatesQueryDto) {
    const where: Prisma.ImageCandidateWhereInput = {
      status: 'pending',
      ...(query.search ? { barcode: { contains: query.search, mode: 'insensitive' } } : {}),
    };
    return this.listByWhere(where, query);
  }

  async listApproved(query: PaginationQueryDto) {
    return this.listByWhere({ status: 'approved' }, query);
  }

  /**
   * Groups candidate rows by barcode — port of `ui.py`'s `renderGcandBlock`
   * layout (one block per barcode, showing every candidate thumbnail for
   * it together) rather than the phase-4 port's original one-card-per-row
   * flat grid. Pagination is over distinct barcodes (moderate scale — low
   * thousands per status, see `image_candidates` row counts — so fetching
   * the full distinct-barcode list and slicing in JS is cheap enough,
   * matching the fetch-everything-then-slice pattern already used
   * elsewhere in this port, e.g. `sites.service.ts`'s pre-check).
   */
  private async listByWhere(
    where: Prisma.ImageCandidateWhereInput,
    query: PaginationQueryDto,
  ) {
    const { page, limit, skip, take } = toSkipTake(query);

    const distinctBarcodeRows = await this.prisma.imageCandidate.findMany({
      where,
      distinct: ['barcode'],
      select: { barcode: true },
      orderBy: { id: 'desc' },
    });
    const total = distinctBarcodeRows.length;
    const pageBarcodes = distinctBarcodeRows.slice(skip, skip + take).map((b) => b.barcode);

    if (!pageBarcodes.length) return { items: [], total, page, limit };

    const [rows, products] = await Promise.all([
      this.prisma.imageCandidate.findMany({
        where: { ...where, barcode: { in: pageBarcodes } },
        orderBy: [{ id: 'desc' }, { rank: 'asc' }],
      }),
      this.prisma.product.findMany({
        where: { barcode: { in: pageBarcodes } },
        select: { barcode: true, name: true },
      }),
    ]);
    const productByBarcode = new Map(products.map((p) => [p.barcode, p.name]));

    const rowsByBarcode = new Map<string, typeof rows>();
    for (const row of rows) {
      const list = rowsByBarcode.get(row.barcode) ?? [];
      list.push(row);
      rowsByBarcode.set(row.barcode, list);
    }

    const items = await Promise.all(
      pageBarcodes.map(async (barcode) => {
        const candidateRows = rowsByBarcode.get(barcode) ?? [];
        const candidates = await Promise.all(
          candidateRows.map(async (candidate) => ({
            id: candidate.id,
            rank: candidate.rank,
            status: candidate.status,
            sourceType: candidate.sourceType,
            selectable: candidate.selectable,
            width: candidate.width,
            height: candidate.height,
            imageUrl: (await this.s3.getPresignedUrl(candidate.storageKey)) ?? candidate.url ?? null,
          })),
        );
        return {
          barcode,
          productName: productByBarcode.get(barcode) ?? null,
          candidates,
        };
      }),
    );

    return { items, total, page, limit };
  }

  /** Port of Python's approve_candidates() + _enqueue_sync_for_barcode(). */
  async approve(barcode: string, rawCandidateIds: number[]): Promise<{ ok: boolean; imageIds: number[]; error?: string }> {
    const candidateIds = rawCandidateIds.slice(0, 2);

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.imageCandidate.updateMany({
        where: { barcode, status: 'pending' },
        data: { status: 'rejected' },
      });
      await tx.imageCandidate.updateMany({
        where: { id: { in: candidateIds } },
        data: { status: 'approved', approvedAt: new Date() },
      });

      const approved = await tx.imageCandidate.findMany({
        where: { barcode, status: 'approved', id: { in: candidateIds } },
        orderBy: { rank: 'asc' },
      });

      if (approved.length === 0) {
        // fallback: candidateIds refer directly to unverified images (no
        // real ImageCandidate rows) — the "fake candidate" case from
        // ImageCandidateRepo.get_pending()'s synthesized fallback rows.
        const imgRows = await tx.image.findMany({
          where: { id: { in: candidateIds }, barcode, verified: false },
          select: { id: true },
        });
        if (imgRows.length === 0) {
          return { ok: false, imageIds: [], error: 'کاندیدا یافت نشد' };
        }
        const imageIds = imgRows.map((r) => r.id);
        await tx.image.updateMany({
          where: { id: { in: imageIds } },
          data: { verified: true, updatedAt: new Date() },
        });
        return { ok: true, imageIds };
      }

      const imageIds: number[] = [];
      for (let slotIdx = 0; slotIdx < approved.length; slotIdx++) {
        const cand = approved[slotIdx];
        const slot = slotIdx + 1;
        const imageId = await this.materializeCandidate(tx, barcode, cand, slot);
        if (imageId) imageIds.push(imageId);
      }

      if (imageIds.length > 0) {
        await tx.image.updateMany({
          where: { id: { in: imageIds } },
          data: { verified: true, updatedAt: new Date() },
        });
      }

      if (imageIds.length > 0) {
        await enqueueSyncForBarcode(tx, barcode, imageIds);
      }

      return { ok: imageIds.length > 0, imageIds };
    });

    return result;
  }

  /** One candidate slot → an images row (+ match), downloading snapp URL-only
   * candidates first. Mirrors _save_to_db() plus the snapp-download branch
   * inside approve_candidates(). */
  private async materializeCandidate(
    tx: Tx,
    barcode: string,
    cand: { id: number; sourceType: string; url: string; filepath: string; storageKey: string; width: number; height: number; snappMatchId: number },
    slot: number,
  ): Promise<number | null> {
    let storageKey = cand.storageKey;
    let width = cand.width;
    let height = cand.height;
    const isSnapp = cand.sourceType === 'snapp';
    const source = isSnapp ? 'snapp' : cand.sourceType === 'local_similarity' ? 'local' : 'google';

    let fileSize = 0;
    let sha256Hash = '';
    let extension = storageKey ? (storageKey.split('.').pop() ?? '') : '';
    let downloadedBuffer: Buffer | null = null;

    if (!storageKey && !cand.filepath && cand.url) {
      const downloaded = await downloadImage(cand.url);
      if (!downloaded) return null;
      downloadedBuffer = downloaded.buffer;
      extension = downloaded.extension;
      sha256Hash = downloaded.sha256Hash;
      fileSize = downloaded.buffer.length;
    } else if (!storageKey) {
      // no filepath/url/storageKey at all — nothing to materialize
      return null;
    }

    const image = await tx.image.create({
      data: {
        filename: '',
        filepath: cand.filepath || `candidate:${cand.id}`,
        storageKey: '',
        barcode,
        width,
        height,
        fileSize,
        sha256Hash,
        extension,
        source,
        verified: false,
      },
    });

    if (downloadedBuffer) {
      storageKey = `${barcode}/${image.id}.${extension}`;
      await this.s3.uploadBuffer(storageKey, downloadedBuffer, `image/${extension === 'jpg' ? 'jpeg' : extension}`);
    }

    const filename = storageKey.split('/').pop() ?? storageKey;
    await tx.image.update({
      where: { id: image.id },
      data: { storageKey, filename },
    });

    const product = await tx.product.findFirst({ where: { barcode } });
    if (product) {
      await tx.match.create({
        data: { productId: product.id, imageId: image.id, method: source, confidence: 0.5, slot },
      });
    }

    if (isSnapp && cand.snappMatchId && slot === 1) {
      await confirmSnappMatchCore(tx, cand.snappMatchId);
    }

    return image.id;
  }

  /** Port of ImageCandidateRepo.mark_all_rejected(). */
  async rejectAll(barcode: string): Promise<{ ok: boolean }> {
    await this.prisma.$transaction(async (tx) => {
      await tx.imageCandidate.deleteMany({
        where: { barcode, status: { in: ['pending', 'approved'] } },
      });
      const unverifiedImages = await tx.image.findMany({
        where: { barcode, verified: false },
        select: { id: true },
      });
      const unverifiedIds = unverifiedImages.map((i) => i.id);
      if (unverifiedIds.length > 0) {
        await tx.match.deleteMany({ where: { imageId: { in: unverifiedIds } } });
        await tx.image.deleteMany({ where: { id: { in: unverifiedIds } } });
      }
    });
    return { ok: true };
  }

  /** Port of ImageCandidateRepo.revoke_approved(). */
  async revoke(candidateId: number): Promise<{ ok: boolean }> {
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.imageCandidate.findFirst({
        where: { id: candidateId, status: 'approved' },
      });
      if (!row) return;

      await tx.imageCandidate.delete({ where: { id: candidateId } });

      if (row.filepath) {
        const image = await tx.image.findFirst({
          where: { barcode: row.barcode, filepath: row.filepath, source: { in: ['google', 'iranian'] }, verified: true },
        });
        if (image) {
          await tx.match.deleteMany({ where: { imageId: image.id } });
          await tx.image.delete({ where: { id: image.id } });
        }
      }
    });
    return { ok: true };
  }

  /** Port of ImageCandidateRepo.clear_rejected(). */
  async clearRejected(barcode: string): Promise<{ ok: boolean; message: string }> {
    await this.prisma.imageCandidate.deleteMany({ where: { barcode, status: 'rejected' } });
    return { ok: true, message: 'رکوردهای رد شده پاک شد. می‌توانید دوباره جستجو کنید.' };
  }
}
