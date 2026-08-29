import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class IssuesService {
  constructor(private readonly prisma: PrismaService) {}

  /** Port of `IssueRepo.resolve(id)` (database.py). */
  async resolve(id: number) {
    const issue = await this.prisma.issue.findUnique({ where: { id } });
    if (!issue) throw new NotFoundException(`Issue ${id} not found`);
    return this.prisma.issue.update({ where: { id }, data: { resolved: true } });
  }
}
