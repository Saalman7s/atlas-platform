import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { KalapixS3Service } from '../s3/s3.service';
import { toSkipTake } from '../common/pagination-query.dto';
import { downloadImage } from '../common/download-image';
import { ImagesQueryDto } from './dto/images-query.dto';

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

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
}
