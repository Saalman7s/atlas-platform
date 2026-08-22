import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { KalapixS3Service } from '../s3/s3.service';
import { toSkipTake } from '../common/pagination-query.dto';
import { ProductsQueryDto } from './dto/products-query.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: KalapixS3Service,
  ) {}

  async list(query: ProductsQueryDto) {
    const { page, limit, skip, take } = toSkipTake(query);

    const where: Prisma.ProductWhereInput = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { nameNormalized: { contains: query.search, mode: 'insensitive' } },
            { barcode: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { id: 'desc' },
        skip,
        take,
      }),
      this.prisma.product.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async findByBarcode(barcode: string) {
    const product = await this.prisma.product.findFirst({
      where: { barcode },
      include: {
        matches: {
          orderBy: { slot: 'asc' },
          include: { image: true },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with barcode ${barcode} not found`);
    }

    const matches = await Promise.all(
      product.matches.map(async (match) => ({
        id: match.id,
        method: match.method,
        confidence: match.confidence,
        slot: match.slot,
        isVerified: match.isVerified,
        image: {
          id: match.image.id,
          filename: match.image.filename,
          source: match.image.source,
          verified: match.image.verified,
          imageUrl: await this.s3.getPresignedUrl(match.image.storageKey),
        },
      })),
    );

    return { ...product, matches };
  }
}
