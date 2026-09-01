import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, UndoLog } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { KalapixS3Service } from '../s3/s3.service';
import { UndoLogService } from '../common/undo-log.service';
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
    private readonly undoLog: UndoLogService,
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

  /**
   * Port of `repair_wecobox_approved_images()` (image_dispatcher.py) — a
   * one-off backfill button for barcodes whose wecobox candidate got
   * approved (`image_candidates.source_type='wecobox' AND status='approved'`)
   * while their Google-sourced images stayed `verified=false`, plus any
   * leftover `pending` wecobox candidates for that barcode.
   *
   * Unlike the Python original — which only flipped `images.verified` and
   * left `sync_status` untouched, requiring two *more* dashboard buttons
   * (`repair-wecobox-sync`, `repair-sync-status-image-ids`) to fully fix
   * the same barcodes — this folds the sync_status fix into the same
   * transaction via `enqueueSyncForBarcode`, so this one action is a
   * complete repair rather than the first of three.
   *
   * Idempotent: running it again with nothing left to fix returns
   * `fixed: 0` and no undo log (nothing to undo).
   */
  async repairWecobox(): Promise<{
    ok: boolean;
    fixed: number;
    barcodes: { barcode: string; count: number }[];
    undoLogId: number | null;
  }> {
    const wecoboxApprovedBarcodes = await this.prisma.imageCandidate.findMany({
      where: { sourceType: 'wecobox', status: 'approved' },
      distinct: ['barcode'],
      select: { barcode: true },
    });

    const fixedBarcodes: { barcode: string; count: number }[] = [];
    const verifiedImageIds: number[] = [];
    const flippedCandidateIds: number[] = [];

    await this.prisma.$transaction(async (tx) => {
      for (const { barcode } of wecoboxApprovedBarcodes) {
        const toVerify = await tx.image.findMany({
          where: { barcode, source: 'google', verified: false, isDuplicate: false },
          select: { id: true },
        });
        if (toVerify.length > 0) {
          const ids = toVerify.map((i) => i.id);
          await tx.image.updateMany({ where: { id: { in: ids } }, data: { verified: true } });
          await enqueueSyncForBarcode(tx, barcode, ids);
          verifiedImageIds.push(...ids);
          fixedBarcodes.push({ barcode, count: ids.length });
        }

        const toFlip = await tx.imageCandidate.findMany({
          where: { barcode, status: 'pending' },
          select: { id: true },
        });
        if (toFlip.length > 0) {
          const ids = toFlip.map((c) => c.id);
          await tx.imageCandidate.updateMany({ where: { id: { in: ids } }, data: { status: 'approved', approvedAt: new Date() } });
          flippedCandidateIds.push(...ids);
        }
      }
    });

    const undoLogId =
      verifiedImageIds.length > 0 || flippedCandidateIds.length > 0
        ? await this.undoLog.record('candidate', 0, 'repair-wecobox', { verifiedImageIds, flippedCandidateIds })
        : null;

    return { ok: true, fixed: verifiedImageIds.length, barcodes: fixedBarcodes, undoLogId };
  }

  /** Reverses `repairWecobox()` — re-hides the images and candidates it touched. */
  async applyUndo(log: UndoLog): Promise<void> {
    if (log.action !== 'repair-wecobox') {
      throw new BadRequestException(`بازگردانی برای اقدام «${log.action}» پشتیبانی نمی‌شود`);
    }
    const state = log.beforeState as { verifiedImageIds: number[]; flippedCandidateIds: number[] };
    await this.prisma.$transaction(async (tx) => {
      if (state.verifiedImageIds.length > 0) {
        await tx.image.updateMany({ where: { id: { in: state.verifiedImageIds } }, data: { verified: false } });
      }
      if (state.flippedCandidateIds.length > 0) {
        await tx.imageCandidate.updateMany({
          where: { id: { in: state.flippedCandidateIds } },
          data: { status: 'pending', approvedAt: null },
        });
      }
    });
  }
}
