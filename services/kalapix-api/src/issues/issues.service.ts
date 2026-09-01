import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { UndoLog } from '@prisma/kalapix-client';
import { PrismaService } from '../prisma/prisma.service';
import { UndoLogService } from '../common/undo-log.service';

@Injectable()
export class IssuesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly undoLog: UndoLogService,
  ) {}

  /** Port of `IssueRepo.resolve(id)` (database.py). */
  async resolve(id: number) {
    const issue = await this.prisma.issue.findUnique({ where: { id } });
    if (!issue) throw new NotFoundException(`Issue ${id} not found`);

    const undoLogId = await this.undoLog.record('issue', id, 'resolve', { resolved: issue.resolved });
    const updated = await this.prisma.issue.update({ where: { id }, data: { resolved: true } });
    return { ...updated, undoLogId };
  }

  /** Reverses `resolve()` — no equivalent existed in the Python original at
   * all (its `IssueRepo` never sets `resolved` back to false anywhere). */
  async applyUndo(log: UndoLog): Promise<void> {
    if (log.action !== 'resolve') {
      throw new BadRequestException(`بازگردانی برای اقدام «${log.action}» پشتیبانی نمی‌شود`);
    }
    const state = log.beforeState as { resolved: boolean };
    await this.prisma.issue.updateMany({ where: { id: log.entityId }, data: { resolved: state.resolved } });
  }
}
