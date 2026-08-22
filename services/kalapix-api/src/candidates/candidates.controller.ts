import { Controller, Get, Query } from '@nestjs/common';
import { PaginationQueryDto } from '../common/pagination-query.dto';
import { CandidatesQueryDto } from './dto/candidates-query.dto';
import { CandidatesService } from './candidates.service';

@Controller('api/v1/candidates')
export class CandidatesController {
  constructor(private readonly candidatesService: CandidatesService) {}

  @Get('approved')
  async listApproved(@Query() query: PaginationQueryDto) {
    return this.candidatesService.listApproved(query);
  }

  @Get()
  async listPending(@Query() query: CandidatesQueryDto) {
    return this.candidatesService.listPending(query);
  }
}
