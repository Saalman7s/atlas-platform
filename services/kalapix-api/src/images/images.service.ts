import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { Prisma, UndoLog } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { KalapixS3Service } from '../s3/s3.service';
import { UndoLogService } from '../common/undo-log.service';
import { toSkipTake } from '../common/pagination-query.dto';
import { downloadImage, fetchImage, ALLOWED_IMAGE_EXTENSIONS } from '../common/download-image';
import { enqueueSyncForBarcode } from '../common/enqueue-sync';
import { buildSyncOnVerifyJobs, parseSyncOnVerifySiteIds } from '../common/sync-on-verify';
import { QueuesService } from '../queues/queues.service';
import { QUEUE_SYNC } from '../queues/queues.constants';
import { ImagesQueryDto } from './dto/images-query.dto';
import { UnverifiedImagesQueryDto } from './dto/unverified-query.dto';

// No `jpeg:` entry — `extensionFromFilename` below normalizes a `.jpeg`
// filename to the `jpg` extension (same format, same Content-Type), so
// nothing in this file ever produces the literal string `'jpeg'` as an
// extension. Keeping a dead `jpeg:` key here would silently drift from
// that the moment someone "fixed" the normalization without noticing.
const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  tiff: 'image/tiff',
};

// Card 38: the multipart-upload path and the URL-fetch path (`downloadImage`)
// must agree on one set of accepted image types — `ALLOWED_IMAGE_EXTENSIONS`
// is the single definition, in `../common/download-image`, imported here
// rather than duplicated.
const ALLOWED_REPLACE_EXTENSIONS = ALLOWED_IMAGE_EXTENSIONS;

type Tx = Prisma.TransactionClient;
type UploadedImageFile = { buffer: Buffer; mimetype: string; originalname: string };

/** Snapshot of an images row's identity-bearing columns — enough to point
 * a row back at its previous file + metadata. */
interface ImageSnapshot {
  storageKey: string;
  filename: string;
  extension: string;
  fileSize: number;
  sha256Hash: string;
  imageVersion: number;
}

type SecondarySlotResult =
  | { mode: 'updated'; imageId: number; before: ImageSnapshot; backupStorageKey: string | null }
  | { mode: 'created'; imageId: number; matchId: number | null };

/** Extracts and validates the extension of an uploaded filename against
 * `ALLOWED_IMAGE_EXTENSIONS` — the same whitelist the URL-fetch path
 * (`downloadImage`) validates its `Content-Type` against, so both intake
 * paths agree on one policy.
 *
 * `.jpeg` is normalized to `jpg` (identical format, identical
 * `image/jpeg` Content-Type) rather than kept as a second, jpeg-only
 * member of the accepted set — that keeps this set literally identical to
 * `ALLOWED_IMAGE_EXTENSIONS`, not a superset only the upload path knows
 * about.
 *
 * Returns `null` — never a fallback extension — for anything not
 * recognized. Card 38: a whitelist that renames an unrecognized extension
 * to `jpg` instead of rejecting it is not a whitelist; every caller must
 * treat `null` as "reject this upload", not paper over it. */
function extensionFromFilename(name: string): string | null {
  const raw = (name.split('.').pop() ?? '').toLowerCase();
  const ext = raw === 'jpeg' ? 'jpg' : raw;
  return ALLOWED_REPLACE_EXTENSIONS.has(ext) ? ext : null;
}

@Injectable()
export class ImagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: KalapixS3Service,
    private readonly undoLog: UndoLogService,
    private readonly queues: QueuesService,
  ) {}

  private readonly logger = new Logger(ImagesService.name);

  /**
   * Port of `_fetch_url_image` (`POST /api/images/fetch-url`) — downloads a
   * URL and returns a base64 preview. No DB write; purely a UI preview
   * helper (approving it as a candidate is a separate, existing flow).
   */
  async fetchUrlPreview(url: string): Promise<{ ok: boolean; error?: string; mime?: string; ext?: string; dataUrl?: string; size?: number }> {
    const result = await fetchImage(url);
    if (!result.ok) {
      this.logger.warn(`fetch-url failed: ${url.slice(0, 300)} — ${result.detail}`);
      return { ok: false, error: result.reason };
    }
    const downloaded = result.image;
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
   * Port of `_unverified_images` (dashboard/api.py) — google- or (KPX-M11) operator-sourced,
   * unverified, non-duplicate images whose barcode belongs to a
   * `skuSource='code'` site and has no verified snapp image yet. This is
   * the manual single-image QA queue, distinct from the bulk
   * candidate-approve flow in `candidates.service.ts`.
   *
   * Unlike the Python original's per-row `mahak_code` subquery — which
   * grouped by barcode with a non-aggregated, unscoped `sp.id` reference
   * (undefined row-selection when a barcode spans multiple sites) — this
   * uses a well-defined `MAX(...)` aggregate instead, so results are at
   * least deterministic even though (like the original) they aren't
   * scoped to a specific site when a barcode spans more than one.
   */
  async listUnverified(query: UnverifiedImagesQueryDto) {
    const page = query.page ?? 1;
    const perPage = query.perPage ?? 24;
    const offset = (page - 1) * perPage;

    const [countRows, rows] = await Promise.all([
      this.prisma.$queryRaw<{ count: bigint }[]>`
        SELECT COUNT(*) AS count
        FROM images i
        WHERE i.source IN ('google', 'operator') AND i.verified = false AND i."isDuplicate" = false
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
        WHERE i.source IN ('google', 'operator') AND i.verified = false AND i."isDuplicate" = false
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
   * one specific unverified image. Unlike the Python original (which
   * ignored the id in the URL and picked "the first unverified image for
   * this barcode" with no `ORDER BY`, silently verifying/rejecting a
   * different row than the one the operator saw), this always targets the
   * exact `id` supplied.
   */
  async verify(id: number, action: 'verify' | 'reject', barcode: string): Promise<{ ok: boolean; undoLogId?: number }> {
    const image = await this.prisma.image.findUnique({ where: { id } });
    // Allow verifying google-sourced images (original review queue) OR
    // operator-uploaded images (source='operator') — see KPX-M8-1 / تصمیم
    // سعید ۱۴۰۵/۰۷/۳۰: OPERATOR می‌تواند تصویری که خودش آپلود کرده را تأیید کند.
    if (!image) return { ok: false };
    const verifiableSource = image.source === 'google' || image.source === 'operator';
    if (image.barcode !== barcode || !verifiableSource || image.verified) {
      return { ok: false };
    }

    if (action === 'reject') {
      const matchesBefore = await this.prisma.match.findMany({ where: { imageId: id } });
      const undoLogId = await this.undoLog.record('image', id, 'reject', {
        isDuplicate: image.isDuplicate,
        matches: matchesBefore.map((m) => ({
          productId: m.productId,
          method: m.method,
          confidence: m.confidence,
          slot: m.slot,
          isVerified: m.isVerified,
        })),
      });
      await this.prisma.$transaction(async (tx) => {
        await tx.match.deleteMany({ where: { imageId: id } });
        await tx.image.update({ where: { id }, data: { isDuplicate: true } });
      });
      return { ok: true, undoLogId };
    }

    const undoLogId = await this.undoLog.record('image', id, 'verify', { verified: image.verified });
    await this.prisma.$transaction(async (tx) => {
      await tx.image.update({ where: { id }, data: { verified: true } });
      await enqueueSyncForBarcode(tx, barcode);
    });
    await this.syncOnVerify(barcode, id);
    return { ok: true, undoLogId };
  }

  /** KPX-M11 — see `common/sync-on-verify.ts`. Runs after the verify
   * transaction committed; a queue failure is logged, never un-verifies
   * (the sync_statuses row is already pending/outdated, so an ADMIN
   * `sync-site` still picks it up). */
  private async syncOnVerify(barcode: string, imageId: number): Promise<void> {
    const allowed = parseSyncOnVerifySiteIds(process.env['KALAPIX_SYNC_ON_VERIFY_SITE_IDS']);
    if (allowed.size === 0) return;
    try {
      const storeProducts = await this.prisma.storeProduct.findMany({
        where: { barcode, siteId: { in: [...allowed] } },
        select: { id: true, siteId: true },
      });
      const queue = this.queues.getQueue(QUEUE_SYNC);
      for (const job of buildSyncOnVerifyJobs(storeProducts, allowed, imageId)) {
        await queue.add(job.name, job.data, job.opts);
        this.logger.log(`sync-on-verify queued ${job.opts.jobId} (barcode ${barcode})`);
      }
    } catch (err) {
      this.logger.error(`sync-on-verify failed for barcode ${barcode} image ${imageId}: ${(err as Error).message}`);
    }
  }

  /** Backs up the object at `oldStorageKey` before it gets overwritten by a
   * new upload to the *same* key (happens when the replacement file has the
   * same extension as the original) — without this, replacing an image
   * with another of the same extension destroys the original bytes
   * irrecoverably (a real risk in the Python original this is ported
   * from, which had no backup at all before overwriting). Returns null
   * when no backup was needed (different key, or nothing to back up). */
  private async backupIfSameKey(oldStorageKey: string, newStorageKey: string): Promise<string | null> {
    if (!oldStorageKey || oldStorageKey !== newStorageKey) return null;
    const oldBytes = await this.s3.downloadBuffer(oldStorageKey);
    if (!oldBytes) return null;
    const backupKey = `undo-backups/${oldStorageKey}.${Date.now()}.bak`;
    await this.s3.uploadBuffer(backupKey, oldBytes);
    return backupKey;
  }

  /**
   * Port of `_replace_image` (dashboard/api.py) — three slot modes:
   *   1      → replace the primary image in place.
   *   2      → add/replace the secondary image for this barcode.
   *   'swap' → the uploaded file becomes primary; the old primary is kept
   *            as the secondary image instead of being discarded.
   * Adapted from Python's local-filesystem paths to MinIO storage keys.
   * Every mode backs up any object it's about to overwrite and records an
   * UndoLog entry so the caller can revert via `applyUndo`.
   */
  async replace(
    id: number,
    file: UploadedImageFile,
    slotRaw: string,
  ): Promise<{ ok: boolean; slot: number | 'swap'; barcode: string; undoLogId: number }> {
    const image = await this.prisma.image.findUnique({ where: { id } });
    if (!image) throw new NotFoundException('تصویر پیدا نشد');

    const slot: number | 'swap' = slotRaw === 'swap' ? 'swap' : Number(slotRaw || 1);
    if (slot !== 'swap' && slot !== 1 && slot !== 2) {
      throw new BadRequestException('slot باید ۱، ۲ یا swap باشد');
    }

    const barcode = image.barcode;
    // Card 38: this call site had no guard at all — an unrecognized
    // extension used to be silently coerced to `jpg` by
    // `extensionFromFilename` itself and stored as one. Reject instead.
    const extension = extensionFromFilename(file.originalname);
    if (!extension) {
      throw new BadRequestException('نوع فایل پشتیبانی نمی‌شود — jpg، png، webp، gif، bmp یا tiff مجاز است');
    }
    const sha256Hash = createHash('sha256').update(file.buffer).digest('hex');

    if (slot === 1) {
      const storageKey = `${barcode}/${id}.${extension}`;
      const before: ImageSnapshot = {
        storageKey: image.storageKey,
        filename: image.filename,
        extension: image.extension,
        fileSize: image.fileSize,
        sha256Hash: image.sha256Hash,
        imageVersion: image.imageVersion,
      };
      const backupStorageKey = await this.backupIfSameKey(image.storageKey, storageKey);
      await this.s3.uploadBuffer(storageKey, file.buffer, file.mimetype);

      const undoLogId = await this.undoLog.record('image', id, 'replace', { slot: 1, before, backupStorageKey });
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
      return { ok: true, slot: 1, barcode, undoLogId };
    }

    if (slot === 'swap') {
      const oldBuffer = await this.s3.downloadBuffer(image.storageKey);
      const oldExtension = image.extension || 'jpg';
      const newStorageKey = `${barcode}/${id}.${extension}`;
      const primaryBefore: ImageSnapshot = {
        storageKey: image.storageKey,
        filename: image.filename,
        extension: image.extension,
        fileSize: image.fileSize,
        sha256Hash: image.sha256Hash,
        imageVersion: image.imageVersion,
      };
      const primaryBackupStorageKey = await this.backupIfSameKey(image.storageKey, newStorageKey);
      await this.s3.uploadBuffer(newStorageKey, file.buffer, file.mimetype);

      let secondary: SecondarySlotResult | null = null;
      const undoLogId = await this.undoLog.record('image', id, 'replace', {
        slot: 'swap',
        primaryBefore,
        primaryBackupStorageKey,
        // filled in after the transaction below, once we know which
        // secondary-slot path ran — Prisma JSON updates are cheap and this
        // keeps the whole swap in one before/after pair.
        secondary: null as SecondarySlotResult | null,
      });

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
          secondary = await this.upsertSecondarySlot(tx, barcode, oldBuffer, oldExtension, image.source);
        }
        await enqueueSyncForBarcode(tx, barcode);
      });

      await this.prisma.undoLog.update({
        where: { id: undoLogId },
        data: { beforeState: { slot: 'swap', primaryBefore, primaryBackupStorageKey, secondary } as unknown as Prisma.InputJsonValue },
      });
      return { ok: true, slot: 'swap', barcode, undoLogId };
    }

    // slot === 2
    let secondary: SecondarySlotResult;
    await this.prisma.$transaction(async (tx) => {
      secondary = await this.upsertSecondarySlot(tx, barcode, file.buffer, extension, 'local');
    });
    const undoLogId = await this.undoLog.record('image', id, 'replace', { slot: 2, secondary: secondary! });
    return { ok: true, slot: 2, barcode, undoLogId };
  }

  /** Creates or updates the slot-2 image row + match for a barcode, uploading `buffer` under a fresh storage key. */
  private async upsertSecondarySlot(
    tx: Tx,
    barcode: string,
    buffer: Buffer,
    extension: string,
    source: string,
  ): Promise<SecondarySlotResult> {
    const existing = await tx.match.findFirst({
      where: { slot: 2, image: { barcode } },
      select: { imageId: true },
    });

    const sha256Hash = createHash('sha256').update(buffer).digest('hex');

    if (existing) {
      const existingImage = await tx.image.findUniqueOrThrow({ where: { id: existing.imageId } });
      const before: ImageSnapshot = {
        storageKey: existingImage.storageKey,
        filename: existingImage.filename,
        extension: existingImage.extension,
        fileSize: existingImage.fileSize,
        sha256Hash: existingImage.sha256Hash,
        imageVersion: existingImage.imageVersion,
      };
      const storageKey = `${barcode}/${existing.imageId}_2.${extension}`;
      const backupStorageKey = await this.backupIfSameKey(existingImage.storageKey, storageKey);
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
      return { mode: 'updated', imageId: existing.imageId, before, backupStorageKey };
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

    let matchId: number | null = null;
    const product = await tx.product.findFirst({ where: { barcode } });
    if (product) {
      const match = await tx.match.create({
        data: { productId: product.id, imageId: image.id, slot: 2, confidence: 1.0, method: 'manual_secondary' },
      });
      matchId = match.id;
    }
    return { mode: 'created', imageId: image.id, matchId };
  }

  /** Restores a single image row from an `ImageSnapshot`, re-uploading its
   * backed-up bytes first if the overwrite landed on the same storage key. */
  private async restoreSnapshot(tx: Tx, imageId: number, before: ImageSnapshot, backupStorageKey: string | null): Promise<void> {
    if (backupStorageKey) {
      const bytes = await this.s3.downloadBuffer(backupStorageKey);
      if (bytes) await this.s3.uploadBuffer(before.storageKey, bytes);
    }
    await tx.image.update({
      where: { id: imageId },
      data: {
        storageKey: before.storageKey,
        filename: before.filename,
        extension: before.extension,
        fileSize: before.fileSize,
        sha256Hash: before.sha256Hash,
        imageVersion: before.imageVersion,
      },
    });
  }

  private async undoSecondarySlot(tx: Tx, secondary: SecondarySlotResult | null): Promise<void> {
    if (!secondary) return;
    if (secondary.mode === 'created') {
      if (secondary.matchId) await tx.match.deleteMany({ where: { id: secondary.matchId } });
      await tx.image.deleteMany({ where: { id: secondary.imageId } });
      return;
    }
    await this.restoreSnapshot(tx, secondary.imageId, secondary.before, secondary.backupStorageKey);
  }

  /**
   * Creates a new Image row for a barcode that currently has none.
   * Accepts either a multipart file upload (takes precedence) or a URL.
   *
   * `source` is set to `'operator'` so these images are distinguishable
   * from google/snapp/local images in reports and the list API.
   *
   * `verified` is set to `false` deliberately — human-picked open-internet
   * images are exactly what the review queue exists for; letting them bypass
   * verification would push unreviewed images straight into the synced set.
   * تصمیم سعید ۱۴۰۵/۰۷/۳۰: OPERATOR می‌تواند تصویر خود را پس از آپلود از
   * طریق `POST /images/:id/verify` تأیید کند — نیاز به ADMIN برای تأیید
   * تصاویر operator نیست. متد `verify()` این مجوز را پیاده‌سازی می‌کند.
   *
   * WooCommerce sync is intentionally NOT triggered here. Whether an
   * operator-added image gets pushed to Oxygen is a separate decision; the
   * image goes through the normal review flow (via verify()) first.
   * هنگام تأیید، `enqueueSyncForBarcode` فراخوانده می‌شود تا تصویر تأییدشده
   * از طریق pipeline موجود به WooCommerce ارسال شود.
   */
  async create(
    barcode: string,
    file?: UploadedImageFile,
    url?: string,
  ): Promise<{ ok: boolean; image: { id: number; barcode: string; storageKey: string; source: string; verified: boolean } }> {
    // Guard: reject if a non-duplicate image already exists for this barcode.
    //
    // ⚠️ TENANT SCOPE GAP (card 39): this guard is global — it blocks every tenant
    // from creating an image for `barcode` once any tenant has done so.  The
    // `products` worklist IS tenant-scoped (`i."tenantId" = p."tenantId"`), so in a
    // multi-tenant deployment one tenant's image silently prevents another tenant
    // from ever uploading one for the same barcode, and the error message even hands
    // over the blocking tenant's image id.
    //
    // Fixing this requires `tenantId` in hand at call time.  `create()` has no
    // tenant today — `CreateImageDto` carries only `barcode` and `url`, and the
    // controller extracts no tenant from the request (no JWT claim, no header, no
    // auth guard).  The image row is created with Prisma's schema default
    // (`tenantId = 'default'`), which is the only tenant in production today, so
    // the bug is latent.
    //
    // To scope this guard correctly, `tenantId` must be added to `CreateImageDto`
    // and threaded through the controller into this method — OR extracted from an
    // auth context once authentication is added to this endpoint.  Do NOT hard-code
    // 'default' here; a wrong-tenant guard on a write path is worse than an
    // unscoped read.
    const existing = await this.prisma.image.findFirst({
      where: { barcode, isDuplicate: false },
      select: { id: true },
    });
    if (existing) {
      throw new BadRequestException(
        `بارکد ${barcode} قبلاً تصویر دارد — برای جایگزینی از POST /images/${existing.id}/replace استفاده کنید`,
      );
    }

    let buffer: Buffer;
    let extension: string;
    let mimetype: string;

    if (file) {
      // Multipart upload path — validate by filename extension, keyed
      // against the same whitelist the URL path uses. Deliberately not
      // `file.mimetype`: that field is client-supplied on a multipart
      // request and no more trustworthy than the filename is — validating
      // it would just move the trust problem, not remove it, so the
      // filename extension (already what determines the stored extension
      // and the S3 key) stays the single source of truth here.
      //
      // Card 38: this guard used to be dead code — `extensionFromFilename`
      // coerced any unrecognized extension to `jpg` *before* this check
      // ran, so `ext` was always a member of the set and the
      // BadRequestException below could never actually throw. It now
      // returns `null` instead of coercing, so this guard can fire.
      const ext = extensionFromFilename(file.originalname);
      if (!ext) {
        throw new BadRequestException('نوع فایل پشتیبانی نمی‌شود — jpg، png، webp، gif، bmp یا tiff مجاز است');
      }
      buffer = file.buffer;
      extension = ext;
      mimetype = file.mimetype;
    } else if (url) {
      // URL fetch path — downloadImage handles size cap (12 MB) + real
      // Content-Type validation (jpg/png/webp/gif/bmp/tiff, matching
      // ALLOWED_REPLACE_EXTENSIONS above — note `jpeg` is normalized to
      // `jpg` on the upload side, so it is not a separate member here
      // either) + SSRF guards. A response whose declared Content-Type
      // isn't a recognized image type is rejected, not coerced to jpg.
      const result = await fetchImage(url);
      if (!result.ok) {
        this.logger.warn(`image url fetch failed: ${url.slice(0, 300)} — ${result.detail}`);
        throw new BadRequestException(result.reason);
      }
      const downloaded = result.image;
      buffer = downloaded.buffer;
      extension = downloaded.extension;
      mimetype = EXT_TO_MIME[extension] ?? 'image/jpeg';
    } else {
      throw new BadRequestException('یا فایل (file) یا آدرس (url) الزامی است');
    }

    const sha256Hash = createHash('sha256').update(buffer).digest('hex');

    // Create a placeholder row first to get the auto-incremented id, then
    // update storageKey once we know the id — same pattern as upsertSecondarySlot.
    const image = await this.prisma.image.create({
      data: {
        filename: '',
        filepath: `operator:${barcode}:${Date.now()}`,
        storageKey: '',
        barcode,
        extension,
        fileSize: buffer.length,
        sha256Hash,
        source: 'operator',
        verified: false,
        imageVersion: 1,
      },
    });

    const storageKey = `${barcode}/${image.id}.${extension}`;

    // Upload to S3 — if this fails, delete the placeholder row so the barcode
    // stays on the worklist and the operator can try again. Without this cleanup,
    // a failed upload leaves an empty-storageKey row that permanently blocks
    // subsequent create attempts (the duplicate guard fires on it).
    try {
      await this.s3.uploadBuffer(storageKey, buffer, mimetype);
    } catch (uploadErr) {
      await this.prisma.image.delete({ where: { id: image.id } }).catch(() => undefined);
      throw uploadErr;
    }

    await this.prisma.image.update({
      where: { id: image.id },
      data: {
        storageKey,
        filename: storageKey.split('/').pop() ?? storageKey,
      },
    });

    return {
      ok: true,
      image: {
        id: image.id,
        barcode: image.barcode,
        storageKey,
        source: 'operator',
        verified: false,
      },
    };
  }

  /** Reverses one `UndoLog` row recorded by `verify`/`replace` above. */
  async applyUndo(log: UndoLog): Promise<void> {
    const state = log.beforeState as Record<string, unknown>;

    if (log.action === 'verify') {
      await this.prisma.image.updateMany({ where: { id: log.entityId }, data: { verified: state.verified as boolean } });
      return;
    }

    if (log.action === 'reject') {
      const matches = (state.matches as Array<{ productId: number; method: string; confidence: number; slot: number; isVerified: boolean }>) ?? [];
      await this.prisma.$transaction(async (tx) => {
        await tx.image.updateMany({ where: { id: log.entityId }, data: { isDuplicate: state.isDuplicate as boolean } });
        for (const m of matches) {
          await tx.match.upsert({
            where: { productId_imageId: { productId: m.productId, imageId: log.entityId } },
            create: { productId: m.productId, imageId: log.entityId, method: m.method, confidence: m.confidence, slot: m.slot, isVerified: m.isVerified },
            update: { method: m.method, confidence: m.confidence, slot: m.slot, isVerified: m.isVerified },
          });
        }
      });
      return;
    }

    if (log.action === 'replace') {
      const slot = state.slot as number | 'swap';
      await this.prisma.$transaction(async (tx) => {
        if (slot === 1) {
          await this.restoreSnapshot(tx, log.entityId, state.before as ImageSnapshot, (state.backupStorageKey as string | null) ?? null);
          return;
        }
        if (slot === 2) {
          await this.undoSecondarySlot(tx, (state.secondary as SecondarySlotResult | null) ?? null);
          return;
        }
        // swap
        await this.restoreSnapshot(
          tx,
          log.entityId,
          state.primaryBefore as ImageSnapshot,
          (state.primaryBackupStorageKey as string | null) ?? null,
        );
        await this.undoSecondarySlot(tx, (state.secondary as SecondarySlotResult | null) ?? null);
      });
      return;
    }

    throw new BadRequestException(`بازگردانی برای اقدام «${log.action}» پشتیبانی نمی‌شود`);
  }
}
