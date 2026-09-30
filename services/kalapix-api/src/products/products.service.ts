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

    // `hasImage=false` needs a NOT EXISTS subquery on a plain String
    // column (Image.barcode) — no Prisma relation exists, so we drop to
    // raw SQL for this branch only.
    if (query.hasImage === false) {
      return this.listMissingImage(page, limit, skip, take, query.search);
    }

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

  /**
   * Returns products that are live on WooCommerce (have at least one
   * `sync_statuses` row with status != 'not_in_wc') but have no
   * non-duplicate Image row.  This is the operator missing-image worklist.
   *
   * "Live on WooCommerce" is the scope because the strategy doc counts
   * 2,219 such products as the real target — the full `products` table
   * has 41k rows including WC-absent products that aren't actionable here.
   *
   * `isDuplicate` images are excluded from the "has an image" check: a
   * product whose only image was marked duplicate stays on the worklist
   * (it effectively has no usable image).
   */
  private async listMissingImage(
    page: number,
    limit: number,
    skip: number,
    take: number,
    search?: string,
  ) {
    const searchClause = search
      ? `AND (p.name ILIKE $3 OR p."nameNormalized" ILIKE $3 OR p.barcode ILIKE $3)`
      : '';
    const searchParam = search ? `%${search}%` : undefined;

    // Core filter: live on WC AND no usable image
    const liveAndMissingBase = `
      FROM products p
      WHERE EXISTS (
        SELECT 1 FROM store_products sp
        JOIN sync_statuses ss ON ss."storeProductId" = sp.id
        WHERE sp.barcode = p.barcode AND ss.status <> 'not_in_wc'
      )
      AND NOT EXISTS (
        SELECT 1 FROM images i
        WHERE i.barcode = p.barcode
          AND i."tenantId" = p."tenantId"
          AND i."isDuplicate" = false
      )
      ${searchClause}
    `;

    type ProductRow = {
      id: number;
      barcode: string;
      name: string;
      nameNormalized: string;
      rawCategory: string;
      rawBrand: string;
      description: string;
      createdAt: Date;
      updatedAt: Date;
    };
    type CountRow = { count: bigint };

    const [countRows, rows] = searchParam
      ? await Promise.all([
          this.prisma.$queryRawUnsafe<CountRow[]>(`SELECT COUNT(*) AS count ${liveAndMissingBase}`, searchParam),
          this.prisma.$queryRawUnsafe<ProductRow[]>(
            `SELECT p.id, p.barcode, p.name, p."nameNormalized", p."rawCategory", p."rawBrand", p.description, p."createdAt", p."updatedAt" ${liveAndMissingBase} ORDER BY p.id DESC LIMIT $1 OFFSET $2`,
            take,
            skip,
            searchParam,
          ),
        ])
      : await Promise.all([
          this.prisma.$queryRaw<CountRow[]>`
            SELECT COUNT(*) AS count
            FROM products p
            WHERE EXISTS (
              SELECT 1 FROM store_products sp
              JOIN sync_statuses ss ON ss."storeProductId" = sp.id
              WHERE sp.barcode = p.barcode AND ss.status <> 'not_in_wc'
            )
            AND NOT EXISTS (
              SELECT 1 FROM images i
              WHERE i.barcode = p.barcode AND i."tenantId" = p."tenantId" AND i."isDuplicate" = false
            )
          `,
          this.prisma.$queryRaw<ProductRow[]>`
            SELECT p.id, p.barcode, p.name, p."nameNormalized", p."rawCategory", p."rawBrand", p.description, p."createdAt", p."updatedAt"
            FROM products p
            WHERE EXISTS (
              SELECT 1 FROM store_products sp
              JOIN sync_statuses ss ON ss."storeProductId" = sp.id
              WHERE sp.barcode = p.barcode AND ss.status <> 'not_in_wc'
            )
            AND NOT EXISTS (
              SELECT 1 FROM images i
              WHERE i.barcode = p.barcode AND i."tenantId" = p."tenantId" AND i."isDuplicate" = false
            )
            ORDER BY p.id DESC LIMIT ${take} OFFSET ${skip}
          `,
        ]);

    return {
      items: rows,
      total: Number(countRows[0]?.count ?? 0),
      page,
      limit,
    };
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
