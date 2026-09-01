import { BadRequestException, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { UndoLogService } from '../common/undo-log.service';
import { ImagesService } from '../images/images.service';
import { IssuesService } from '../issues/issues.service';
import { CandidatesService } from '../candidates/candidates.service';

/**
 * One shared endpoint to reverse any recorded `UndoLog` row, regardless of
 * which domain service produced it — `entity` on the row picks which
 * service's `applyUndo` runs. Lets every risky write (image verify/reject/
 * replace, issue resolve, wecobox repair) offer the same "بازگردانی" action
 * in the frontend without a bespoke undo route per feature.
 */
@Controller('api/v1/undo')
export class UndoController {
  constructor(
    private readonly undoLog: UndoLogService,
    private readonly imagesService: ImagesService,
    private readonly issuesService: IssuesService,
    private readonly candidatesService: CandidatesService,
  ) {}

  @Get('recent')
  async recent(@Query('limit') limit?: string) {
    return this.undoLog.recent(limit ? Number(limit) : undefined);
  }

  @Post(':id')
  async undo(@Param('id', ParseIntPipe) id: number) {
    const log = await this.undoLog.getActive(id);

    switch (log.entity) {
      case 'image':
        await this.imagesService.applyUndo(log);
        break;
      case 'issue':
        await this.issuesService.applyUndo(log);
        break;
      case 'candidate':
        await this.candidatesService.applyUndo(log);
        break;
      default:
        throw new BadRequestException(`بازگردانی برای «${log.entity}» پشتیبانی نمی‌شود`);
    }

    await this.undoLog.markUndone(id);
    return { ok: true };
  }
}
