import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { KalapixS3Service } from '../s3/s3.service';
import { toSkipTake } from '../common/pagination-query.dto';
import { ImagesQueryDto } from './dto/images-query.dto';

@Injectable()
export class ImagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: KalapixS3Service,
  ) {}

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
