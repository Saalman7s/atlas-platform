import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { KalapixS3Service } from '../s3/s3.service';
import { toSkipTake } from '../common/pagination-query.dto';
import { CandidatesQueryDto } from './dto/candidates-query.dto';
import { PaginationQueryDto } from '../common/pagination-query.dto';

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

  private async listByWhere(
    where: Prisma.ImageCandidateWhereInput,
    query: PaginationQueryDto,
  ) {
    const { page, limit, skip, take } = toSkipTake(query);

    const [rows, total] = await Promise.all([
      this.prisma.imageCandidate.findMany({
        where,
        orderBy: { id: 'desc' },
        skip,
        take,
      }),
      this.prisma.imageCandidate.count({ where }),
    ]);

    const barcodes = [...new Set(rows.map((row) => row.barcode))];
    const products = barcodes.length
      ? await this.prisma.product.findMany({
          where: { barcode: { in: barcodes } },
          select: { barcode: true, name: true },
        })
      : [];
    const productByBarcode = new Map(products.map((p) => [p.barcode, p.name]));

    const items = await Promise.all(
      rows.map(async (candidate) => ({
        id: candidate.id,
        barcode: candidate.barcode,
        rank: candidate.rank,
        status: candidate.status,
        productName: productByBarcode.get(candidate.barcode) ?? null,
        imageUrl:
          (await this.s3.getPresignedUrl(candidate.storageKey)) ?? candidate.url ?? null,
      })),
    );

    return { items, total, page, limit };
  }
}
