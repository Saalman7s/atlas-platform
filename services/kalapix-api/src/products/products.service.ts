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
      return this.listMissingImage(page, limit, skip, take, query.search, query.store);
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
   *
   * `store` (optional, KPX-M8-1 / ۱۴۰۵/۰۷/۳۰): when supplied, restricts to
   * products that have a store_products row on the site with this domain
   * (e.g. `o2-market.ir` for the Oxygen Oxygen filter).  Always parameterised
   * — never string-interpolated.
   */
  private async listMissingImage(
    page: number,
    limit: number,
    skip: number,
    take: number,
    search?: string,
    store?: string,
  ) {
    // Build filter params and corresponding SQL clauses dynamically so that
    // every combination (no filter / search only / store only / both) uses
    // the same $queryRawUnsafe path and never interpolates user input.
    const filterParams: (string | number)[] = [];

    let searchClause = '';
    if (search) {
      filterParams.push(`%${search}%`);
      const idx = filterParams.length;
      searchClause = `AND (p.name ILIKE $${idx} OR p."nameNormalized" ILIKE $${idx} OR p.barcode ILIKE $${idx})`;
    }

    // When a store domain is requested, join sites into the liveness subquery
    // and restrict by domain.  The join is inside EXISTS so it is never a
    // cross-join; only store_products rows for the named site are considered.
    let storeJoinSQL = '';
    let storeDomainClause = '';
    if (store) {
      filterParams.push(store);
      const idx = filterParams.length;
      storeJoinSQL = `JOIN sites s ON s.id = sp."siteId"`;
      storeDomainClause = `AND s.domain = $${idx}`;
    }

    // LIMIT / OFFSET come after the filter params so their indices are stable
    // across count and rows queries.
    const limitIdx = filterParams.length + 1;
    const offsetIdx = filterParams.length + 2;

    const baseSQL = `
      FROM products p
      WHERE EXISTS (
        SELECT 1 FROM store_products sp
        ${storeJoinSQL}
        JOIN sync_statuses ss ON ss."storeProductId" = sp.id
        WHERE sp.barcode = p.barcode
          AND sp."wpProductId" > 0
          AND ss.status <> 'not_in_wc'
          ${storeDomainClause}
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
      imageSkippedAt: Date | null;
      imageSkipCount: number;
      createdAt: Date;
      updatedAt: Date;
    };
    type CountRow = { count: bigint };

    const [countRows, rows] = await Promise.all([
      this.prisma.$queryRawUnsafe<CountRow[]>(
        `SELECT COUNT(*) AS count ${baseSQL}`,
        ...filterParams,
      ),
      this.prisma.$queryRawUnsafe<ProductRow[]>(
        `SELECT p.id, p.barcode, p.name, p."nameNormalized", p."rawCategory", p."rawBrand", p.description, p."imageSkippedAt", p."imageSkipCount", p."createdAt", p."updatedAt" ${baseSQL} ORDER BY p."imageSkippedAt" ASC NULLS FIRST, p.id DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        ...filterParams,
        take,
        skip,
      ),
    ]);

    return {
      items: rows,
      total: Number(countRows[0]?.count ?? 0),
      page,
      limit,
    };
  }

  /**
   * KPX-M12 — operator's «پیدا نشد» on /missing-images. The product is not
   * removed: `listMissingImage` orders by `imageSkippedAt ASC NULLS FIRST`,
   * so never-skipped products come first and skipped ones rotate to the end
   * (oldest skip first), where the next operator can still try them.
   */
  async skipImage(id: number): Promise<{ ok: boolean; imageSkipCount: number }> {
    const exists = await this.prisma.product.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw new NotFoundException(`Product ${id} not found`);
    const updated = await this.prisma.product.update({
      where: { id },
      data: { imageSkippedAt: new Date(), imageSkipCount: { increment: 1 } },
      select: { imageSkipCount: true },
    });
    return { ok: true, imageSkipCount: updated.imageSkipCount };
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
