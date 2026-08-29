import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { Prisma } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { KalapixS3Service } from '../s3/s3.service';
import { toSkipTake } from '../common/pagination-query.dto';
import { downloadImage } from '../common/download-image';
import { enqueueSyncForBarcode } from '../common/enqueue-sync';
import { ImagesQueryDto } from './dto/images-query.dto';
import { UnverifiedImagesQueryDto } from './dto/unverified-query.dto';

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const ALLOWED_REPLACE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'tiff']);

type Tx = Prisma.TransactionClient;
type UploadedImageFile = { buffer: Buffer; mimetype: string; originalname: string };

function extensionFromFilename(name: string): string {
  const ext = (name.split('.').pop() ?? '').toLowerCase();
  return ALLOWED_REPLACE_EXTENSIONS.has(ext) ? ext : 'jpg';
}

@Injectable()
export class ImagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: KalapixS3Service,
  ) {}

  /**
   * Port of `_fetch_url_image` (`POST /api/images/fetch-url`) — downloads a
   * URL and returns a base64 preview. No DB write; purely a UI preview
   * helper (approving it as a candidate is a separate, existing flow).
   */
  async fetchUrlPreview(url: string): Promise<{ ok: boolean; error?: string; mime?: string; ext?: string; dataUrl?: string; size?: number }> {
    const downloaded = await downloadImage(url);
    if (!downloaded) return { ok: false, error: 'دریافت ناموفق' };
    const mime = EXT_TO_MIME[downloaded.extension] ?? 'image/jpeg';
    return {
      ok: true,
      mime,
      ext: `.${downloaded.extension}`,
      dataUrl: `data:${mime};base64,${downloaded.buffer.toString('base64')}`,
      size: downloaded.buffer.length,
    };
  }

  /** Port of `_serve_remote_image` (`GET /api/fetch-url-img`) — proxies a remote image for a UI `<img>` tag. */
  async fetchUrlImageBytes(url: string): Promise<{ buffer: Buffer; mime: string } | null> {
    const downloaded = await downloadImage(url);
    if (!downloaded) return null;
    return { buffer: downloaded.buffer, mime: EXT_TO_MIME[downloaded.extension] ?? 'image/jpeg' };
  }

  async list(query: ImagesQueryDto) {
    const { page, limit, skip, take } = toSkipTake(query);

    const where: Prisma.ImageWhereInput = {
      isDuplicate: false,
      ...(query.source ? { source: query.source } : {}),
      ...(query.verified !== undefined ? { verified: query.verified } : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.image.findMany({
        where,
        orderBy: { id: 'desc' },
        skip,
        take,
      }),
      this.prisma.image.count({ where }),
    ]);

    const items = await Promise.all(
      rows.map(async (image) => ({
        id: image.id,
        barcode: image.barcode,
        source: image.source,
        verified: image.verified,
        storageKey: image.storageKey,
        imageUrl: await this.s3.getPresignedUrl(image.storageKey),
      })),
    );

    return { items, total, page, limit };
  }

  /**
   * Port of `_unverified_images` (dashboard/api.py) — google-sourced,
   * unverified, non-duplicate images whose barcode belongs to a
   * `skuSource='code'` site and has no verified snapp image yet. This is
   * the manual single-image QA queue, distinct from the bulk
   * candidate-approve flow in `candidates.service.ts`.
   */
  async listUnverified(query: UnverifiedImagesQueryDto) {
    const page = query.page ?? 1;
    const perPage = query.perPage ?? 24;
    const offset = (page - 1) * perPage;

    const [countRows, rows] = await Promise.all([
      this.prisma.$queryRaw<{ count: bigint }[]>`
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
      `,
      this.prisma.$queryRaw<
        { id: number; barcode: string; storageKey: string; filename: string; width: number; height: number; createdAt: Date; product_name: string | null }[]
      >`
        SELECT i.id, i.barcode, i."storageKey", i.filename, i.width, i.height, i."createdAt",
               p.name AS product_name
        FROM images i
        LEFT JOIN products p ON p.barcode = i.barcode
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
        ORDER BY i.id DESC
        LIMIT ${perPage} OFFSET ${offset}
      `,
    ]);

    const items = await Promise.all(
      rows.map(async (row) => {
        const extraRows = await this.prisma.$queryRaw<{ mahak_code: number | null; wc_sync_status: string | null }[]>`
          SELECT
            (SELECT MAX(CASE WHEN sp.sku ~ '^\d+$' THEN sp.sku::integer ELSE NULL END)
               FROM store_products sp WHERE sp.barcode = ${row.barcode}) AS mahak_code,
            (SELECT ss.status FROM sync_statuses ss
               JOIN store_products sp2 ON sp2.id = ss."storeProductId"
               WHERE sp2.barcode = ${row.barcode}
               ORDER BY ss.id DESC LIMIT 1) AS wc_sync_status
        `;
        const extra = extraRows[0];
        return {
          id: row.id,
          barcode: row.barcode,
          productName: row.product_name,
          width: row.width,
          height: row.height,
          createdAt: row.createdAt,
          imageUrl: await this.s3.getPresignedUrl(row.storageKey),
          mahakCode: extra?.mahak_code ?? null,
          wcSyncStatus: extra?.wc_sync_status ?? null,
        };
      }),
    );

    return { items, total: Number(countRows[0]?.count ?? 0), page, perPage };
  }

  /**
   * Port of the `POST /api/images/{id}/verify` handler — marks or rejects
   * one specific unverified image (the Python version picked "the first
   * unverified image for this barcode"; operating on the given `id`
   * directly is more precise now that the QA grid always supplies it).
   */
  async verify(id: number, action: 'verify' | 'reject', barcode: string): Promise<{ ok: boolean }> {
    const image = await this.prisma.image.findUnique({ where: { id } });
    if (!image || image.barcode !== barcode || image.source !== 'google' || image.verified) {
      return { ok: false };
    }

    if (action === 'reject') {
      await this.prisma.$transaction(async (tx) => {
        await tx.match.deleteMany({ where: { imageId: id } });
        await tx.image.update({ where: { id }, data: { isDuplicate: true } });
      });
      return { ok: true };
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.image.update({ where: { id }, data: { verified: true } });
      await enqueueSyncForBarcode(tx, barcode);
    });
    return { ok: true };
  }

  /**
   * Port of `_replace_image` (dashboard/api.py) — three slot modes:
   *   1      → replace the primary image in place.
   *   2      → add/replace the secondary image for this barcode.
   *   'swap' → the uploaded file becomes primary; the old primary is kept
   *            as the secondary image instead of being discarded.
   * Adapted from Python's local-filesystem paths to MinIO storage keys.
   */
  async replace(id: number, file: UploadedImageFile, slotRaw: string): Promise<{ ok: boolean; slot: number | 'swap'; barcode: string }> {
    const image = await this.prisma.image.findUnique({ where: { id } });
    if (!image) throw new NotFoundException('تصویر پیدا نشد');

    const slot: number | 'swap' = slotRaw === 'swap' ? 'swap' : Number(slotRaw || 1);
    if (slot !== 'swap' && slot !== 1 && slot !== 2) {
      throw new BadRequestException('slot باید ۱، ۲ یا swap باشد');
    }

    const barcode = image.barcode;
    const extension = extensionFromFilename(file.originalname);
    const sha256Hash = createHash('sha256').update(file.buffer).digest('hex');

    if (slot === 1) {
      const storageKey = `${barcode}/${id}.${extension}`;
      await this.s3.uploadBuffer(storageKey, file.buffer, file.mimetype);
      await this.prisma.$transaction(async (tx) => {
        await tx.image.update({
          where: { id },
          data: {
            storageKey,
            filename: storageKey.split('/').pop() ?? storageKey,
            extension,
            fileSize: file.buffer.length,
            sha256Hash,
            imageVersion: { increment: 1 },
          },
        });
        await enqueueSyncForBarcode(tx, barcode);
      });
      return { ok: true, slot: 1, barcode };
    }

    if (slot === 'swap') {
      const oldBuffer = await this.s3.downloadBuffer(image.storageKey);
      const oldExtension = image.extension || 'jpg';
      const newStorageKey = `${barcode}/${id}.${extension}`;
      await this.s3.uploadBuffer(newStorageKey, file.buffer, file.mimetype);

      await this.prisma.$transaction(async (tx) => {
        await tx.image.update({
          where: { id },
          data: {
            storageKey: newStorageKey,
            filename: newStorageKey.split('/').pop() ?? newStorageKey,
            extension,
            fileSize: file.buffer.length,
            sha256Hash,
            source: 'local',
            verified: true,
            imageVersion: { increment: 1 },
          },
        });

        if (oldBuffer) {
          await this.upsertSecondarySlot(tx, barcode, oldBuffer, oldExtension, image.source);
        }
        await enqueueSyncForBarcode(tx, barcode);
      });
      return { ok: true, slot: 'swap', barcode };
    }

    // slot === 2
    await this.prisma.$transaction(async (tx) => {
      await this.upsertSecondarySlot(tx, barcode, file.buffer, extension, 'local');
    });
    return { ok: true, slot: 2, barcode };
  }

  /** Creates or updates the slot-2 image row + match for a barcode, uploading `buffer` under a fresh storage key. */
  private async upsertSecondarySlot(tx: Tx, barcode: string, buffer: Buffer, extension: string, source: string): Promise<void> {
    const existing = await tx.match.findFirst({
      where: { slot: 2, image: { barcode } },
      select: { imageId: true },
    });

    const sha256Hash = createHash('sha256').update(buffer).digest('hex');

    if (existing) {
      const storageKey = `${barcode}/${existing.imageId}_2.${extension}`;
      await this.s3.uploadBuffer(storageKey, buffer);
      await tx.image.update({
        where: { id: existing.imageId },
        data: {
          storageKey,
          filename: storageKey.split('/').pop() ?? storageKey,
          extension,
          fileSize: buffer.length,
          sha256Hash,
          imageVersion: { increment: 1 },
        },
      });
      return;
    }

    const image = await tx.image.create({
      data: {
        filename: '',
        filepath: `replace:${barcode}:${Date.now()}`,
        storageKey: '',
        barcode,
        extension,
        fileSize: buffer.length,
        sha256Hash,
        source,
        verified: false,
        imageVersion: 1,
      },
    });
    const storageKey = `${barcode}/${image.id}_2.${extension}`;
    await this.s3.uploadBuffer(storageKey, buffer);
    await tx.image.update({
      where: { id: image.id },
      data: { storageKey, filename: storageKey.split('/').pop() ?? storageKey },
    });

    const product = await tx.product.findFirst({ where: { barcode } });
    if (product) {
      await tx.match.create({
        data: { productId: product.id, imageId: image.id, slot: 2, confidence: 1.0, method: 'manual_secondary' },
      });
    }
  }
}
