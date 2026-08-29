import { Controller, Param, ParseIntPipe, Post } from '@nestjs/common';
import { IssuesService } from './issues.service';

/** Port of `POST /api/issues/{id}/resolve` (dashboard/api.py). */
@Controller('api/v1/issues')
export class IssuesController {
  constructor(private readonly issuesService: IssuesService) {}

  @Post(':id/resolve')
  async resolve(@Param('id', ParseIntPipe) id: number) {
    return this.issuesService.resolve(id);
  }
}
