import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Generic before-state recorder for mutating actions on live data
 * (image verify/reject/replace, issue resolve, wecobox repair) — each
 * domain service records a row here right before it mutates something,
 * then implements its own `applyUndo(log)` to reverse it. `UndoController`
 * dispatches by `entity` to the right service; this service only owns the
 * log rows themselves (record / fetch / mark-undone), no domain logic.
 */
@Injectable()
export class UndoLogService {
  constructor(private readonly prisma: PrismaService) {}

  async record(entity: string, entityId: number, action: string, beforeState: unknown): Promise<number> {
    const row = await this.prisma.undoLog.create({
      data: { entity, entityId, action, beforeState: beforeState as Prisma.InputJsonValue },
    });
    return row.id;
  }

  async getActive(id: number) {
    const log = await this.prisma.undoLog.findUnique({ where: { id } });
    if (!log) throw new NotFoundException('اقدام یافت نشد');
    if (log.undone) throw new BadRequestException('این اقدام قبلاً بازگردانی شده است');
    return log;
  }

  async markUndone(id: number): Promise<void> {
    await this.prisma.undoLog.update({ where: { id }, data: { undone: true, undoneAt: new Date() } });
  }

  /** Recent undoable actions across all entities — backs a small "اقدامات اخیر" panel. */
  async recent(limit = 20) {
    return this.prisma.undoLog.findMany({ orderBy: { id: 'desc' }, take: limit });
  }
}
