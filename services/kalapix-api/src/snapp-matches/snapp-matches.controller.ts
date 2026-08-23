import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { SnappMatchesQueryDto } from './dto/snapp-matches-query.dto';
import { MatchIdDto } from './dto/match-id.dto';
import { SearchImportDto } from './dto/search-import.dto';
import { SnappMatchesService } from './snapp-matches.service';

@Controller('api/v1/snapp-matches')
export class SnappMatchesController {
  constructor(private readonly snappMatchesService: SnappMatchesService) {}

  @Get()
  async listPending(@Query() query: SnappMatchesQueryDto) {
    return this.snappMatchesService.listPending(query);
  }

  @Post('confirm')
  async confirm(@Body() dto: MatchIdDto) {
    return this.snappMatchesService.confirm(dto.matchId);
  }

  @Post('reject')
  async reject(@Body() dto: MatchIdDto) {
    return this.snappMatchesService.reject(dto.matchId);
  }

  @Post('search-import')
  async searchImport(@Body() dto: SearchImportDto) {
    return this.snappMatchesService.processSearchImport(dto.data);
  }
}
